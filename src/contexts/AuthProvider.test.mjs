import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function createRenderer(file, modules, globals = {}) {
  const hooks = [];
  const updates = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = initial;
      return [hooks[index], value => {
        hooks[index] = typeof value === 'function' ? value(hooks[index]) : value;
        updates.push({ index, value: hooks[index] });
      }];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = { current: initial };
      return hooks[index];
    },
    useEffect(effect) {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = effect();
    },
    useMemo(factory) {
      cursor++;
      return factory();
    }
  };
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX }
  });
  const exports = {};
  runInNewContext(outputText, {
    exports,
    console: { error() {} },
    ...globals,
    require(name) {
      if (name === 'react') return react;
      if (name === 'react/jsx-runtime') return {
        jsx: (type, props) => ({ type, props }),
        jsxs: (type, props) => ({ type, props })
      };
      if (name in modules) return modules[name];
      throw new Error(`Unexpected import: ${name}`);
    }
  });
  return {
    updates,
    render(name, props = {}) {
      cursor = 0;
      return exports[name](props);
    }
  };
}

function createAuthHarness() {
  let notify;
  let timerId = 0;
  const timers = new Map();
  const roleLoads = [];
  const renderer = createRenderer(new URL('./AuthProvider.jsx', import.meta.url), {
    '../lib/supabase': {
      isSupabaseConfigured: true,
      supabase: { auth: { onAuthStateChange(callback) {
        notify = callback;
        return { data: { subscription: { unsubscribe() {} } } };
      } } }
    },
    '../features/auth/cloudAuth.mjs': {
      signInWithSupabase() {},
      loadCloudRole: () => new Promise((resolve, reject) => roleLoads.push({ resolve, reject }))
    },
    './authContextValue': { AuthContext: { Provider: 'provider' } }
  }, {
    setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); }
  });
  const state = () => renderer.render('AuthProvider').props.value;
  state();
  return {
    state,
    updates: renderer.updates,
    emit: (event, session) => notify(event, session),
    async finishRole(role = 'ADMIN', error = null) {
      const [id, callback] = timers.entries().next().value;
      timers.delete(id);
      const pending = callback();
      const request = roleLoads.at(-1);
      if (error) request.reject(error);
      else request.resolve(role);
      await pending;
    }
  };
}

const session = { user: { id: 'user-a' }, access_token: 'initial' };

test('same-user focus and token refresh do not unmount protected screens or reset roles', async () => {
  const auth = createAuthHarness();
  auth.emit('INITIAL_SESSION', session);
  assert.equal(auth.state().loading, true);
  await auth.finishRole();
  for (const event of ['SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED']) {
    auth.updates.length = 0;
    auth.emit(event, { ...session, access_token: event });
    assert.equal(auth.state().loading, false);
    assert.equal(auth.state().role, 'ADMIN');
    assert.equal(auth.state().session.access_token, event);
    await auth.finishRole();
    assert.equal(auth.updates.some(update => update.index === 3 && update.value === true), false);
    assert.equal(auth.updates.some(update => update.index === 1 && update.value === 'VIEWER'), false);
  }
});

test('repeated auth events during initial role loading keep the initial access gate', async () => {
  const auth = createAuthHarness();
  auth.emit('INITIAL_SESSION', session);
  auth.emit('SIGNED_IN', { ...session });
  assert.equal(auth.state().loading, true);
  await auth.finishRole();
  assert.equal(auth.state().loading, false);
  assert.equal(auth.state().role, 'ADMIN');
});

test('switching users gates access and sign-out clears the session and role', async () => {
  const auth = createAuthHarness();
  auth.emit('SIGNED_IN', session);
  await auth.finishRole();
  auth.emit('SIGNED_IN', { user: { id: 'user-b' } });
  assert.equal(auth.state().loading, true);
  assert.equal(auth.state().role, 'VIEWER');
  await auth.finishRole('QA');
  assert.equal(auth.state().role, 'QA');
  auth.emit('SIGNED_OUT', null);
  assert.equal(auth.state().session, null);
  assert.equal(auth.state().role, 'VIEWER');
  assert.equal(auth.state().loading, false);
});

test('failed background permission checks still fail closed and report the error', async () => {
  const auth = createAuthHarness();
  auth.emit('SIGNED_IN', session);
  await auth.finishRole();
  auth.emit('TOKEN_REFRESHED', session);
  await auth.finishRole(null, new Error('Role service unavailable'));
  assert.equal(auth.state().role, 'VIEWER');
  assert.notEqual(auth.state().roleError, '');
  assert.equal(auth.state().loading, false);
});

test('file selection and cancellation keep the correspondence form open without submitting', () => {
  let writes = 0;
  const renderer = createRenderer(new URL('../features/documents/CorrespondenceManager.jsx', import.meta.url), {
    '../../lib/supabase': { supabase: { from: () => ({
      select: () => ({ order: async () => ({ data: [], error: null }) }),
      insert: () => { writes++; throw new Error('Unexpected save during file selection'); }
    }) } },
    '../../contexts/AuthContext': { useAuth: () => ({ user: session.user, role: 'ADMIN' }) },
    '../../components/ui/ConfirmDialog': { confirmAction: async () => true },
    sonner: { toast: { success() {}, error() {}, warning() {} } },
    'lucide-react': Object.fromEntries(['Send', 'Inbox', 'Plus', 'Search', 'Loader2', 'X',
      'CheckCircle2', 'Clock', 'Trash2', 'FileText'].map(name => [name, name]))
  });
  const elements = node => {
    if (!node || typeof node !== 'object') return [];
    if (Array.isArray(node)) return node.flatMap(elements);
    return [node, ...elements(node.props?.children)];
  };
  const render = () => elements(renderer.render('default'));
  render().find(node => node.type === 'button' && node.props.children?.[1] === ' Thêm Công văn').props.onClick();
  render().find(node => node.type === 'input' && node.props.placeholder === 'VD: 123/CV-BVBM')
    .props.onChange({ target: { value: '123/CV' } });
  const file = { name: 'attachment.pdf', size: 10 };
  const input = render().find(node => node.type === 'input' && node.props.type === 'file');
  assert.equal(input.props.className.includes('hidden'), false);
  input.props.onChange({ target: { files: [file] } });
  input.props.onChange({ target: { files: [] } });
  const tree = render();
  const overlay = tree.find(node => node.props?.className?.includes('fixed inset-0'));
  assert.ok(overlay);
  assert.equal(overlay.props.onClick, undefined);
  assert.equal(tree.find(node => node.props?.placeholder === 'VD: 123/CV-BVBM').props.value, '123/CV');
  assert.equal(writes, 0);
});
