// src/global.d.ts

// Khai báo cho TypeScript biết rằng: Hãy bỏ qua việc kiểm tra kiểu dữ liệu
// khi import các file .jsx và .js. Hãy coi chúng như kiểu 'any'.
declare module '*.jsx';
declare module '*.js';