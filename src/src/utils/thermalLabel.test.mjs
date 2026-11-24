import { test } from 'node:test';
import assert from 'node:assert/strict';
import { printThermalLabel } from './thermalLabel.mjs';

test('tem nhiệt sử dụng textContent và gọi hộp thoại in, không chèn HTML', () => {
  const createElement = tag => ({
    tag, children: [], style: {}, appendChild(node) { this.children.push(node); },
    remove() { this.removed = true; },
  });
  let encodedSvg = '';
  const inner = { createElement, head: createElement('head'), body: createElement('body'), importNode: node => node };
  let printed = false;
  const frame = createElement('iframe');
  frame.contentDocument = inner;
  frame.contentWindow = { focus() {}, print() { printed = true; }, DOMParser: class {
    parseFromString(svg) { encodedSvg = svg; return { documentElement: { localName: 'svg' } }; }
  } };
  const doc = { createElement: () => frame, body: createElement('body') };
  printThermalLabel('TEM', [['Tên', '<img onerror=alert(1)>']], 'batch-123', doc);
  assert.equal(printed, true);
  assert.equal(inner.body.children[1].children[0].children[0].textContent, 'Tên: <img onerror=alert(1)>');
  assert.match(encodedSvg, /<svg/);
  assert.match(inner.head.children[0].textContent, /80mm 50mm/);
  frame.contentWindow.onafterprint();
  assert.equal(frame.removed, true);
});

test('không in nếu thiếu mã định danh', () => {
  assert.throws(() => printThermalLabel('TEM', [], '', {}), /Thiếu mã định danh/);
});
