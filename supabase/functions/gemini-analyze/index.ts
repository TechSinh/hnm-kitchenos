// deno-lint-ignore-file no-explicit-any
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Danh sách model dự phòng (ưu tiên model ổn định trước)
const MODEL_FALLBACKS = [
  "gemini-2.5-flash",       // Model ổn định, khuyên dùng[reference:1]
  "gemini-3.1-flash-lite",  // Hạn mức cao, tốc độ nhanh[reference:2]
  "gemini-2.0-flash",       // Dự phòng cũ hơn[reference:3]
];

async function callGeminiWithFallback(promptText: string, mimeType: string, base64Data: string, apiKey: string) {
  const errors: string[] = [];

  for (const model of MODEL_FALLBACKS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: promptText },
                { inline_data: { mime_type: mimeType, data: base64Data } }
              ]
            }]
          })
        });

        if (response.ok) {
          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return { success: true, result: text, modelUsed: model };
        }

        if (response.status === 503 || response.status === 429) {
          const waitMs = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
          await new Promise(r => setTimeout(r, waitMs));
          continue;
        }

        throw new Error(`HTTP ${response.status}`);
      } catch (err: any) {
        errors.push(`[${model}] ${err.message}`);
      }
    }
  }

  throw new Error(`Hệ thống AI đang quá tải. Chi tiết: ${errors.slice(-2).join(' | ')}`);
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { file_url, file_type } = await req.json()
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) throw new Error('Chưa cấu hình GEMINI_API_KEY')

    const fileRes = await fetch(file_url)
    if (!fileRes.ok) throw new Error(`Không thể tải file: ${fileRes.statusText}`)
    const fileBuffer = await fileRes.arrayBuffer()
    
    const uint8Array = new Uint8Array(fileBuffer);
    let binaryString = '';
    const chunkSize = 8192;
    for (let i = 0; i < uint8Array.length; i += chunkSize) {
      binaryString += String.fromCharCode.apply(null, uint8Array.subarray(i, i + chunkSize) as any);
    }
    const base64Data = btoa(binaryString);

    const promptText = "Bạn là chuyên gia ẩm thực và quản lý bếp. Hãy tóm tắt ngắn gọn nội dung chính của tài liệu này và đưa ra đánh giá (nếu có). Trả lời bằng tiếng Việt, định dạng Markdown.";
    const mimeType = file_type || "image/jpeg";

    const aiResult = await callGeminiWithFallback(promptText, mimeType, base64Data, apiKey);

    return new Response(JSON.stringify({ success: true, result: aiResult.result, model: aiResult.modelUsed }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})