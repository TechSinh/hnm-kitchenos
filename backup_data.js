import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// 1. KHAI BÁO THÔNG TIN KẾT NỐI
const SUPABASE_URL = 'https://kjesaymkfykdqbkvpgtp.supabase.co';
// ⚠️ DÁN KEY SERVICE_ROLE VÀO ĐÂY (nằm gọn trong 2 dấu nháy đơn)
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZXNheW1rZnlrZHFia3ZwZ3RwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NDE0NzY5NSwiZXhwIjoyMTA5NzIzNjk1fQ.XYMgT1C4R6dAs3rPZv3_Rs-hynJRbqwQf8XMwdDOKQk';

// 2. KIỂM TRA KEY (In ra màn hình để debug)
console.log('--- KIỂM TRA KEY ---');
console.log('Độ dài key:', SUPABASE_KEY.length);
if (SUPABASE_KEY.length > 22) {
  console.log('Mã ký tự thứ 22:', SUPABASE_KEY.charCodeAt(22));
}
console.log('20 ký tự đầu:', SUPABASE_KEY.substring(0, 20) + '...');
console.log('--------------------');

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