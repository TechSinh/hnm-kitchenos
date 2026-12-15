// eslint.config.js
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

const reactHooksRules =
  reactHooks.configs?.flat?.recommended?.rules ||
  reactHooks.configs?.recommended?.rules || {
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
  };

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'supabase/**',
      'backups/**',
      // Tệp worker pdf.js đã minify của bên thứ ba, không phải mã nguồn dự án
      'public/pdf.worker.min.js',
      // Bản sao lưu trữ của một đợt vá cũ; mã đang chạy nằm trong src/
      'hnm-kitchenos-fixed-files-v2/**',
    ],
  },

  // 1. BẮT BUỘC KIỂM TRA CHẶT BIẾN/HÀM CHƯA KHAI BÁO CHO TOÀN BỘ .js / .jsx / .mjs
  {
    files: ['**/*.{js,jsx,mjs}'],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.es2021,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooksRules,
      'no-undef': 'error',
      'no-useless-escape': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'no-unused-vars': [
        'warn',
        {
          varsIgnorePattern: '^[A-Z_]|^_',
          argsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  // 2. CẤU HÌNH CHO .ts / .tsx (DÙNG TYPESCRIPT-ESLINT)
  ...tseslint.configs.recommended.map((cfg) => ({
    ...cfg,
    files: ['**/*.{ts,tsx}'],
  })),
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        ...globals.browser,
        ...globals.es2021,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooksRules,
      'no-undef': 'off',
      'no-unused-vars': 'off',
      'react-hooks/set-state-in-effect': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          varsIgnorePattern: '^[A-Z_]|^_',
          argsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      // Warn (khong chan gate) de theo doi giam dan; nang len error sau khi sach.
      '@typescript-eslint/no-explicit-any': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  // 3. CHO PHÉP BIẾN NODEJS Ở FILE CẤU HÌNH & FILE TEST
  {
    files: ['*.config.{js,mjs,cjs}', 'scripts/**/*.{js,mjs}', '**/*.test.{js,mjs,ts,tsx}'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },

  // 4. SCRIPT NODE (ESM) Ở THƯ MỤC GỐC VÀ BỘ KIỂM THỬ E2E: chỉ cấp biến dựng sẵn của Node,
  //    không cấp require/__dirname để vẫn bắt lỗi dùng nhầm CommonJS trong ESM
  {
    files: ['*.{js,mjs}', 'tests/**/*.{js,mjs,ts}'],
    languageOptions: {
      globals: {
        ...globals.nodeBuiltin,
      },
    },
  },

  // Script chạy bằng Node (cổng QA, công cụ vận hành): cần biến Node như process
  {
    files: ['qa/**/*.mjs', 'scripts/**/*.{js,mjs}'],
    languageOptions: { globals: { ...globals.node } },
  },
];