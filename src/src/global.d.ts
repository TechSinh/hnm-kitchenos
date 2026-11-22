// src/global.d.ts
// Khai báo cho các module JS/JSX/MJS chưa có type. Type safety cho logic
// các file .mjs được đảm bảo bằng node --test, không bật checkJs toàn cục.

declare module '*.jsx';
declare module '*.js';
declare module '*.mjs';