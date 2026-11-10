import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Danh sách TẤT CẢ các bảng mà phần mềm của bạn đang gọi
const danhSachBang = [
  'staff', 'hnm_staff_profiles', 'hnm_recruitment_campaigns', 'hnm_candidates',
  'hnm_documents_repository', 'hnm_correspondences', 'document_folders', 'document_metadata',
  'hnm_inventory_transactions', 'hnm_daily_menus', 'hnm_distribution_logs',
  'hnm_violations', 'hnm_incidents', 'hnm_three_step_inspections',
  'hnm_surveys', 'hnm_canteen_shifts', 'hnm_audit_logs'
];

async function kiemTra() {
  console.log("⏳ Đang tự động quét toàn bộ Database...\n");
  let loiCount = 0;

  for (const table of danhSachBang) {
    const { error } = await supabase.from(table).select('*').limit(1);
    
    if (error) {
      console.log(`❌ LỖI BẢNG [${table}]: ${error.message}`);
      loiCount++;
    } else {
      console.log(`✅ OK [${table}]`);
    }
  }

  console.log(`\n🎯 KẾT QUẢ: Có ${loiCount} bảng đang bị lỗi.`);
}

kiemTra();