import { supabase } from './supabaseClient' // Trỏ tới tệp khởi tạo supabase client của bạn

async function testSupabaseConnection() {
  console.log('Đang kiểm tra kết nối tới Supabase Production...')

  try {
    // Thử truy vấn bảng ingredients hoặc một bảng hệ thống bất kỳ đã có trong 66 migration
    const { error, count } = await supabase
      .from('ingredients')
      .select('*', { count: 'exact', head: true })

    if (error) {
      console.error('❌ Lỗi kết nối Supabase:', error.message)
      return false
    }

    console.log('✅ Kết nối Supabase thành công! Tổng số bản ghi nguyên liệu hiện tại:', count)
    return true
  } catch (err) {
    console.error('❌ Lỗi ngoại lệ khi kết nối:', err)
    return false
  }
}

// Gọi hàm test
testSupabaseConnection()