import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { file_url, file_name, prompt_text } = await req.json()
    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')

    if (!GEMINI_API_KEY) throw new Error("Chưa cấu hình GEMINI_API_KEY")

    // Tải file từ Supabase Storage để phân tích
    const fileRes = await fetch(file_url)
    const fileBuffer = await fileRes.arrayBuffer()
    const base64Data = btoa(String.fromCharCode(...new Uint8Array(fileBuffer)))
    
    // Xác định loại file (ảnh hay pdf)
    let mimeType = "image/jpeg"
    if (file_name.endsWith('.pdf')) mimeType = "application/pdf"
    else if (file_name.endsWith('.png')) mimeType = "image/png"
    else if (file_name.endsWith('.doc') || file_name.endsWith('.docx')) {
        // Gemini hiện chưa hỗ trợ đọc trực tiếp file Word qua API Vision, nên ta sẽ yêu cầu tóm tắt dựa trên tên file
        mimeType = "text/plain"
    }

    // Gọi Google Gemini API (Model 1.5 Flash)
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: `Bạn là chuyên gia bếp ăn bệnh viện. Hãy phân tích tài liệu/hình ảnh sau có tên "${file_name}" và tóm tắt nội dung chính, các điểm lưu ý quan trọng. Trả lời bằng tiếng Việt ngắn gọn.` },
            { inline_data: { mime_type: mimeType, data: base64Data } }
          ]
        }]
      })
    })

    const aiData = await response.json()
    const resultText = aiData.candidates[0].content.parts[0].text

    return new Response(
      JSON.stringify({ success: true, result: resultText }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    )
  }
})