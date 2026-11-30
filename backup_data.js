import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';

// 1. THÔNG TIN KẾT NỐI: chỉ đọc từ .env.test (không commit), không ghi khóa vào mã nguồn
config({ path: '.env.test' });
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.test.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// 3. DANH SÁCH BẢNG CẦN BACKUP
const tables = [
  'dishes', 'staff', 'hnm_staff_profiles', 'hnm_products', 'hnm_daily_menus',
  'hnm_dish_bom', 'hnm_correspondences', 'document_folders', 'document_metadata',
  'hnm_documents_repository', 'hnm_violations', 'hnm_incidents', 'hnm_three_step_inspections',
  'hnm_surveys', 'sales_transactions', 'hnm_attendance', 'production_batches', 
  'hnm_therapeutic_orders', 'hnm_canteen_shifts', 'hnm_recruitment_campaigns', 'hnm_candidates'
];

async function backupTable(table) {
  console.log(`Đang kéo dữ liệu bảng: ${table}...`);
  
  // Gọi API lấy dữ liệu
  const { data, error } = await supabase.from(table).select('*');
  
  if (error) {
    console.error(`❌ Lỗi bảng ${table}:`, error.message);
    return;
  }

  // Tạo thư mục chứa nếu chưa có
  const dir = path.join(process.cwd(), 'HNM_Database_Backup');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir);

  // Ghi ra file JSON
  fs.writeFileSync(
    path.join(dir, `${table}.json`),
    JSON.stringify(data, null, 2)
  );
  console.log(`✅ Đã lưu ${data.length} dòng vào ${table}.json`);
}

async function runBackup() {
  console.log('🚀 Bắt đầu Backup toàn bộ Database...\n');
  for (const table of tables) {
    await backupTable(table);
  }
  console.log('\n🎉 HOÀN TẤT! Toàn bộ dữ liệu đã được lưu vào thư mục HNM_Database_Backup');
}

runBackup();