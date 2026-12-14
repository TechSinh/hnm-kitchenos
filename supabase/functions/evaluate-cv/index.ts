import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  // Đặt secret ALLOWED_ORIGIN (ví dụ https://<ten-mien>.vercel.app) để thu hẹp; chưa đặt thì giữ '*'.
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

serve(async (req) => {
  // Xử lý CORS Preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Hàm gọi OpenAI tốn tiền: bắt buộc phiên đăng nhập thật (không chấp nhận anon key) và role quản lý.
  const authHeader = req.headers.get('Authorization') ?? ''
  const userClient = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: authHeader } } },
  )
  const { data: userData, error: userErr } = await userClient.auth.getUser()
  if (userErr || !userData?.user) {
    return json({ success: false, error: 'Unauthorized' }, 401)
  }
  const { data: allowed, error: roleErr } = await userClient.rpc('has_any_role', {
    allowed_roles: ['ADMIN', 'MANAGER'],
  })
  if (roleErr || allowed !== true) {
    return json({ success: false, error: 'Forbidden' }, 403)
  }

  try {
    // 1. Nhận dữ liệu từ Frontend
    const { cv_text, test_score, job_title, requirements } = await req.json()

    if (!cv_text || !job_title) {
      throw new Error("Thiếu thông tin CV hoặc Vị trí ứng tuyển")
    }
    if (String(cv_text).length > 30000) {
      throw new Error("CV quá dài (tối đa 30.000 ký tự)")
    }

    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
    if (!OPENAI_API_KEY) {
      throw new Error("Chưa cấu hình OPENAI_API_KEY trên server")
    }

    // 2. Xây dựng Prompt gửi cho AI
    // Yêu cầu AI trả về định dạng JSON nghiêm ngặt
    const prompt = `
      Bạn là một chuyên gia Nhân sự (HR) cấp cao trong lĩnh vực Bếp ăn Bệnh viện.
      Hãy đánh giá ứng viên cho vị trí: "${job_title}".
      
      Yêu cầu công việc: ${requirements || 'Không có mô tả chi tiết'}
      Điểm bài Test trực tiếp của ứng viên: ${test_score || 0}/100.
      
      Nội dung CV của ứng viên:
      ${cv_text}
      
      Hãy phân tích và trả về kết quả dưới dạng JSON object với cấu trúc chính xác như sau (KHÔNG trả về text nào khác ngoài JSON):
      {
        "overall_score": (số từ 0-100, đánh giá tổng quan),
        "experience_score": (số từ 0-100, điểm kinh nghiệm),
        "skills_score": (số từ 0-100, điểm kỹ năng chuyên môn),
        "attitude_score": (số từ 0-100, thái độ/thể hiện trong CV),
        "summary": "Tóm tắt 2-3 câu về mức độ phù hợp của ứng viên",
        "strengths": ["Điểm mạnh 1", "Điểm mạnh 2", "Điểm mạnh 3"],
        "weaknesses": ["Điểm cần lưu ý 1", "Điểm cần lưu ý 2"],
        "recommendation": "NHẬN" hoặc "CÂN NHẮC" hoặc "TỪ CHỐI"
      }
    `;

    // 3. Gọi OpenAI API (Sử dụng GPT-4o-mini cho nhanh và rẻ)
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }, // Ép AI trả về JSON
        temperature: 0.2, // Giảm sự sáng tạo, tăng độ chính xác
      }),
    })

    const aiData = await response.json()
    
    if (aiData.error) {
      throw new Error(aiData.error.message)
    }

    // 4. Parse kết quả JSON từ AI và trả về cho Frontend
    const resultText = aiData.choices[0].message.content
    const resultJSON = JSON.parse(resultText)

    return new Response(
      JSON.stringify({ success: true, data: resultJSON }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    )
  }
})