import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { GoogleGenerativeAI } from "npm:@google/generative-ai@^0.21.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GeminiRequest {
  action: "ANALYZE_LEFTOVER_VISION" | "CHECK_CCP_SAFETY" | "GENERATE_RCA_CAPA";
  image_base64?: string;
  claimed_weight_kg?: number;
  dish_name?: string;
  ccp_temperature?: number;
  cooking_batch_code?: string;
  incident_summary?: string;
  notes?: string;
}

function parseBase64Image(rawBase64: string): { mimeType: string; data: string } {
  const match = rawBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2].trim() };
  }
  return { mimeType: "image/jpeg", data: rawBase64.trim() };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("404") ||
    msg.includes("high demand") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("RESOURCE_EXHAUSTED")
  );
}

async function generateJsonWithFallback(
  genAI: GoogleGenerativeAI,
  content: string | Array<string | { text: string } | { inlineData: { mimeType: string; data: string } }>
): Promise<{ parsed: unknown; modelUsed: string }> {
  const envModel = Deno.env.get("GEMINI_MODEL")?.trim();
  const candidates = Array.from(
    new Set(
      [
        envModel,
        "gemini-3.8-flash",
        "gemini-3.5-flash",
        "gemini-3.0-flash",
        "gemini-2.5-flash",
      ].filter((m): m is string => Boolean(m))
    )
  );

  let lastError: unknown;

  for (const modelName of candidates) {
    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: 0.1,
        topP: 0.95,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
      },
    });

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const result = await model.generateContent(content as never);
        const rawText = result.response.text();
        const parsed = JSON.parse(rawText);
        return { parsed, modelUsed: modelName };
      } catch (err) {
        lastError = err;
        if (!isRetryableGeminiError(err)) {
          throw err;
        }
        if (attempt < 2) {
          await sleep(600 * attempt);
        }
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(String(lastError || "Không thể kết nối tới Gemini API"));
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      throw new Error("Chưa cấu hình GEMINI_API_KEY trong Supabase Secrets!");
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const body: GeminiRequest = await req.json();

    if (body.action === "ANALYZE_LEFTOVER_VISION") {
      if (!body.image_base64) {
        throw new Error("Thiếu hình ảnh mặt cân (image_base64)!");
      }

      const parsedImage = parseBase64Image(body.image_base64);
      const claimedWeight = Number(body.claimed_weight_kg ?? 0);

      const prompt = `SYSTEM INSTRUCTION: Bạn là Trợ lý AI QA & HACCP chuyên nghiệp tại Bệnh viện (HNM KitchenOS).
Nhiệm vụ:
1. Phân tích ảnh chụp mặt cân hiển thị số cân thức ăn thừa. Đọc chính xác chỉ số khối lượng (quy đổi ra kg nếu màn hình hiển thị g/gram) trên màn hình hiển thị của cân (Vision OCR).
2. Đối chiếu chỉ số đọc được từ ảnh với số kg nhân viên nhập tay (${claimedWeight} kg).
3. Tính weight_variance_kg = abs(ocr_detected_weight_kg - claimed_weight_kg) và variance_percent (nếu claimed_weight_kg > 0 thì (weight_variance_kg / claimed_weight_kg) * 100, ngược lại 0 nếu ocr_detected_weight_kg = 0, hoặc 100 nếu lệch).
4. Đánh giá độ tin cậy và cảnh báo nghi vấn sai lệch (warning_flag = true nếu variance_percent > 10 hoặc không đọc rõ số cân).
5. Xuất JSON đúng schema sau:
{
  "ocr_detected_weight_kg": number,
  "claimed_weight_kg": number,
  "weight_variance_kg": number,
  "variance_percent": number,
  "is_authentic": boolean,
  "confidence_score": number,
  "qa_notes": "string",
  "warning_flag": boolean
}`;

      const { parsed, modelUsed } = await generateJsonWithFallback(genAI, [
        { text: prompt },
        {
          inlineData: {
            mimeType: parsedImage.mimeType,
            data: parsedImage.data,
          },
        },
      ]);

      return new Response(
        JSON.stringify({ success: true, model_used: modelUsed, data: parsed }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (body.action === "CHECK_CCP_SAFETY") {
      const temp = Number(body.ccp_temperature ?? 0);
      const isViolation = temp < 70.0;

      const prompt = `SYSTEM INSTRUCTION (PARTS Framework):
- Persona: Chuyên gia An toàn Thực phẩm & Trưởng phòng QA Bệnh viện.
- Act: Đánh giá điểm kiểm soát tới hạn CCP (Nhiệt độ tâm thức ăn chín sau chế biến).
- Theme: Tuân thủ Quyết định 1246/QĐ-BYT & Tiêu chuẩn HACCP Bệnh viện.
- Input Data: Mẻ nấu: ${body.cooking_batch_code || "N/A"}, Món ăn: ${body.dish_name || "N/A"}, Nhiệt độ đo: ${temp}°C (Ngưỡng an toàn >= 70°C), Ghi chú: ${body.notes || "Không có"}.

Hãy xuất JSON theo đúng schema:
{
  "ccp_status": "${isViolation ? "VIOLATION_RED" : "PASSED_GREEN"}",
  "temperature_measured": ${temp},
  "is_safe": ${!isViolation},
  "root_cause_analysis": "string",
  "corrective_actions": ["Hành động 1", "Hành động 2"],
  "telegram_alert_message": "string"
}`;

      const { parsed, modelUsed } = await generateJsonWithFallback(genAI, prompt);

      return new Response(
        JSON.stringify({ success: true, model_used: modelUsed, data: parsed }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (body.action === "GENERATE_RCA_CAPA") {
      const prompt = `SYSTEM INSTRUCTION: Bạn là Chuyên gia Quản lý Chất lượng & An toàn Thực phẩm Bếp ăn Bệnh viện (HNM KitchenOS).
Hãy phân tích sự cố vận hành / VSATTP dưới đây và lập báo cáo RCA & CAPA chuẩn quy trình nội bộ:
- Mẻ nấu / Mã tham chiếu: ${body.cooking_batch_code || "N/A"}
- Món ăn / Khu vực: ${body.dish_name || "N/A"}
- Nội dung sự cố: ${body.incident_summary || body.notes || "Chưa mô tả chi tiết"}

Xuất JSON theo đúng schema:
{
  "incident_code": "string",
  "severity": "LOW | MEDIUM | HIGH | CRITICAL",
  "root_cause_5_whys": ["Why 1", "Why 2", "Why 3"],
  "corrective_actions": ["Hành động khắc phục ngay", "Hành động phòng ngừa lâu dài"],
  "owner_role": "string",
  "due_hours": number,
  "report_summary": "string"
}`;

      const { parsed, modelUsed } = await generateJsonWithFallback(genAI, prompt);

      return new Response(
        JSON.stringify({ success: true, model_used: modelUsed, data: parsed }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    throw new Error("Action không hợp lệ!");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});