import { createClient } from '@supabase/supabase-js';

export const isMockDataEnabled = false;

// Lấy thông tin từ file .env.local
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Kiểm tra nếu thiếu cấu hình thì cảnh báo rõ ràng (Tránh lỗi trắng trang khó hiểu)
if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    "LỖI CẤU HÌNH: Không tìm thấy VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY.\n" +
    "Vui lòng kiểm tra lại file .env.local ở thư mục gốc của dự án."
  );
}

// Khởi tạo Supabase Client
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseAnonKey || 'placeholder-key'
);