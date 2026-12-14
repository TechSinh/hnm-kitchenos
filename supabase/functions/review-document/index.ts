import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') // Lấy từ biến môi trường
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

// Đọc claim `role` từ JWT. Chữ ký đã được nền tảng kiểm khi verify_jwt = true (supabase/config.toml).
function jwtRole(req: Request): string | null {
  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).role ?? null
  } catch {
    return null
  }
}

serve(async (req) => {
  // Hàm này chỉ do Database Webhook gọi (dùng service role để ghi document_metadata):
  // từ chối mọi JWT khác, kể cả anon key hay phiên người dùng.
  if (jwtRole(req) !== 'service_role') {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    })
  }

  try {
    const { record } = await req.json() // Database webhook gửi dữ liệu sang
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // 1. Tải file PDF từ Storage
    const fileName = record.file_url.split('/').pop()
    const { data: fileData, error: downloadError } = await supabase.storage.from('documents').download(fileName)
    if (downloadError) throw downloadError

    // Chuyển file sang dạng Base64 để gửi cho AI
    const buffer = await fileData.arrayBuffer()
    const base64Data = btoa(String.fromCharCode(...new Uint8Array(buffer)))

    // 2. Gửi cho Gemini AI đọc
    const prompt = `Bạn là Trưởng phòng QA của bệnh viện. Hãy đọc file đính kèm (báo cáo VSATTP) và kiểm tra: 
    - Có chữ ký không?
    - Ngày tháng có hợp lệ không?
    Trả về định dạng JSON: {"status": "PASS" hoặc "FAIL", "reason": "Lý do chi tiết"}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inlineData: { mimeType: "application/pdf", data: base64Data } }
          ]
        }]
      })
    })

    const aiResult = await response.json()
    const aiText = aiResult.candidates[0].content.parts[0].text
    // Parse JSON từ câu trả lời của AI
    const aiJson = JSON.parse(aiText.replace(/```json/g, '').replace(/```/g, ''))

    // 3. Cập nhật kết quả vào Database
    await supabase.from('document_metadata').update({
      status: aiJson.status === 'PASS' ? 'MANAGER_APPROVED' : 'PENDING', // Nếu Pass thì duyệt luôn, nếu Fail thì để Sếp xem
      ai_feedback: aiJson.reason
    }).eq('doc_id', record.doc_id)

    return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json" } })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } })
  }
})