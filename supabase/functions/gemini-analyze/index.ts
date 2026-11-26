// deno-lint-ignore-file no-explicit-any
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Danh sách model dự phòng (ưu tiên model ổn định trước)
const MODEL_FALLBACKS = [
  "gemini-2.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-2.0-flash",
];

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const uint8Array = new Uint8Array(buffer);
  let binaryString = "";
  const chunkSize = 8192;
  for (let i = 0; i < uint8Array.length; i += chunkSize) {
    binaryString += String.fromCharCode.apply(
      null,
      uint8Array.subarray(i, i + chunkSize) as any
    );
  }
  return btoa(binaryString);
}

function cleanBase64Input(rawBase64: string): string {
  const trimmed = String(rawBase64 || "").trim();
  const commaIdx = trimmed.indexOf(",");
  return commaIdx >= 0 ? trimmed.slice(commaIdx + 1).trim() : trimmed;
}

async function callGeminiWithFallback(
  promptText: string,
  mimeType: string,
  base64Data: string,
  apiKey: string
) {
  const errors: string[] = [];

  for (const model of MODEL_FALLBACKS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: promptText },
                    { inline_data: { mime_type: mimeType, data: base64Data } },
                  ],
                },
              ],
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return { success: true, result: text, modelUsed: model };
        }

        if (response.status === 503 || response.status === 429) {
          const waitMs = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }

        throw new Error(`HTTP ${response.status}`);
      } catch (err: any) {
        errors.push(`[${model}] ${err.message}`);
      }
    }
  }

  throw new Error(
    `Hệ thống AI đang quá tải. Chi tiết: ${errors.slice(-2).join(" | ")}`
  );
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) throw new Error("Chưa cấu hình GEMINI_API_KEY");

    // 1. Nhánh Vision OCR đối soát ảnh cân thức ăn thừa
    if (body?.action === "ANALYZE_LEFTOVER_VISION") {
      const base64Data = cleanBase64Input(body?.image_base64);
      if (!base64Data) {
        throw new Error("Thiếu dữ liệu ảnh image_base64 cho ANALYZE_LEFTOVER_VISION");
      }

      const claimedWeight = Number(body?.claimed_weight_kg);
      const hasClaimedWeight = Number.isFinite(claimedWeight);
      const mimeType = body?.file_type || "image/jpeg";

      const promptText = [
        "Bạn là chuyên gia kiểm soát định lượng và an toàn thực phẩm bếp ăn bệnh viện.",
        "Hãy quan sát ảnh mặt cân / khay thức ăn thừa:",
        "1. Đọc chữ số hiển thị rõ nhất trên mặt cân (nếu có) và ước lượng khối lượng thực tế (kg).",
        hasClaimedWeight
          ? `2. Đối chiếu với khối lượng khai báo của nhân viên: ${claimedWeight} kg, tính mức chênh lệch ước tính và đánh giá độ khớp.`
          : "2. Nêu nhận xét về mức độ rõ nét của mặt cân và tính minh bạch của ảnh.",
        "3. Ghi chú ngắn gọn loại thực phẩm/món ăn nhìn thấy trên cân (nếu nhận diện được).",
        "Trả lời bằng tiếng Việt rõ ràng, mạch lạc, định dạng Markdown.",
      ].join("\n");

      const aiResult = await callGeminiWithFallback(
        promptText,
        mimeType,
        base64Data,
        apiKey
      );

      return new Response(
        JSON.stringify({
          success: true,
          action: "ANALYZE_LEFTOVER_VISION",
          claimed_weight_kg: hasClaimedWeight ? claimedWeight : null,
          result: aiResult.result,
          model: aiResult.modelUsed,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // 2. Nhánh phân tích tài liệu / hình ảnh qua file_url
    const { file_url, file_type } = body || {};
    if (!file_url || typeof file_url !== "string") {
      throw new Error("Thiếu tham số file_url hợp lệ");
    }

    const fileRes = await fetch(file_url);
    if (!fileRes.ok) {
      throw new Error(`Không thể tải file: ${fileRes.statusText}`);
    }
    const fileBuffer = await fileRes.arrayBuffer();
    const base64Data = arrayBufferToBase64(fileBuffer);

    const promptText =
      "Bạn là chuyên gia ẩm thực và quản lý bếp. Hãy tóm tắt ngắn gọn nội dung chính của tài liệu này và đưa ra đánh giá (nếu có). Trả lời bằng tiếng Việt, định dạng Markdown.";
    const mimeType = file_type || "image/jpeg";

    const aiResult = await callGeminiWithFallback(
      promptText,
      mimeType,
      base64Data,
      apiKey
    );

    return new Response(
      JSON.stringify({
        success: true,
        result: aiResult.result,
        model: aiResult.modelUsed,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});