import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

const supa = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const email = process.env.QA_EMAIL;
const password = process.env.QA_PASSWORD;

if (!email || !password) {
  console.error('Thiếu QA_EMAIL hoặc QA_PASSWORD trong .env.test');
  process.exit(1);
}

const { data, error } = await supa.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { role: 'admin', full_name: 'QA Automation' },
});

if (error) {
  if (/already been registered|already exists/i.test(error.message)) {
    console.log('USER ĐÃ TỒN TẠI — bỏ qua tạo mới:', email);
    process.exit(0);
  }
  console.error('CREATE_USER ERROR:', error.message);
  process.exit(1);
}

console.log('USER CREATED:', data.user.id, email);