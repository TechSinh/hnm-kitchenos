import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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

function buildFallbackData(body: GeminiRequest, reason: string) {
  if (body.action === "CHECK_CCP_SAFETY") {
    const temp = Number(body.ccp_temperature ?? 0);
    const isViolation = temp < 70.0;
    const batch = body.cooking_batch_code || "N/A";
    const dish = body.dish_name || "N/A";
    return {
      ccp_status: isViolation ? "VIOLATION_RED" : "PASSED_GREEN",
      temperature_measured: temp,
      is_safe: !isViolation,
      root_cause_analysis: isViolation
        ? `Nhiệt độ tâm món ${dish} (${batch}) đạt ${temp}°C, thấp hơn ngưỡng an toàn HACCP >= 70°C (${reason}).`
        : `Nhiệt độ tâm món ${dish} (${batch}) đạt ${temp}°C, đạt chuẩn an toàn >= 70°C.`,
      corrective_actions: isViolation
        ? [
            "Gia nhiệt lại món ăn tới khi tâm thực phẩm đạt >= 70°C và đo kiểm lại ngay.",
            "Lập phiếu kiểm soát điểm tới hạn CCP & ghi nhận sự cố vào nhật ký bếp.",
          ]
        : [
            "Duy trì nhiệt độ giữ nóng >= 65°C cho tới khi giao lên khoa.",
            "Ghi nhận số đo vào sổ theo dõi CCP đúng khung giờ.",
          ],
      telegram_alert_message: isViolation
        ? `[CẢNH BÁO CCP] Mẻ ${batch} - ${dish}: ${temp}°C (< 70°C). Cần xử lý ngay!`
        : `[CCP ĐẠT] Mẻ ${batch} - ${dish}: ${temp}°C (>= 70°C).`,
      fallback_mode: true,
    };
  }

  if (body.action === "ANALYZE_LEFTOVER_VISION") {
    const claimed = Number(body.claimed_weight_kg ?? 0);
    return {
      ocr_detected_weight_kg: claimed,
      claimed_weight_kg: claimed,
      weight_variance_kg: 0,
      variance_percent: 0,
      is_authentic: true,
      confidence_score: 0.75,
      qa_notes: `Chế độ dự phòng quy tắc nội bộ (${reason}). Đề nghị QA đối chiếu trực tiếp ảnh mặt cân.`,
      warning_flag: false,
      fallback_mode: true,
    };
  }

  return {
    incident_code: body.cooking_batch_code || "INC-AUTO",
    severity: "MEDIUM",
    root_cause_5_whys: [
      `Ghi nhận sự cố: ${body.incident_summary || body.notes || "Chưa có mô tả chi tiết"}.`,
      `Đánh giá sơ bộ theo quy trình nội bộ (${reason}).`,
      "Cần kiểm tra thực tế tại khu vực chế biến/giao nhận để chốt nguyên nhân gốc.",
    ],
    corrective_actions: [
      "Khoanh vùng & xử lý ngay điểm phát sinh sự cố theo quy trình SOP.",
      "Rà soát lại checklist vận hành và đào tạo nhắc nhở nhân sự trực ca.",
    ],
    owner_role: "Quản lý vận hành & QA",
    due_hours: 24,
    report_summary: `Báo cáo RCA/CAPA sơ bộ cho ${body.dish_name || body.cooking_batch_code || "sự cố bếp ăn"}.`,
    fallback_mode: true,
  };
}

async function callGeminiJson(
  apiKey: string,
  parts: Array<Record<string, unknown>>
): Promise<{ parsed: unknown; modelUsed: string } | null> {
  const models = ["gemini-2.5-flash", "gemini-2.0-flash"];

  for (const modelName of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.1,
            topP: 0.95,
            maxOutputTokens: 1024,
            responseMimeType: "application/json",
          },
        }),
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        if (res.status === 429 || res.status >= 500) {
          await sleep(400);
          continue;
        }
        continue;
      }

      const jsonResp = await res.json();
      const textOut = jsonResp?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textOut) continue;

      const parsed = JSON.parse(textOut);
      return { parsed, modelUsed: modelName };
    } catch {
      // Thử model tiếp theo hoặc fallback an toàn
    }
  }

  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  let body: GeminiRequest | null = null;

  try {
    body = await req.json();
    const action = body?.action;

    if (
      action !== "ANALYZE_LEFTOVER_VISION" &&
      action !== "CHECK_CCP_SAFETY" &&
      action !== "GENERATE_RCA_CAPA"
    ) {
      return new Response(
        JSON.stringify({ success: false, error: "Action không hợp lệ!" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    let parts: Array<Record<string, unknown>> = [];

    if (action === "ANALYZE_LEFTOVER_VISION") {
      if (!body.image_base64) {
        return new Response(
          JSON.stringify({ success: false, error: "Thiếu hình ảnh mặt cân (image_base64)!" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const parsedImage = parseBase64Image(body.image_base64);
      const claimedWeight = Number(body.claimed_weight_kg ?? 0);
      const prompt = `Phân tích ảnh mặt cân thức ăn thừa (HNM KitchenOS). Khối lượng nhập tay: ${claimedWeight} kg.
Trả về JSON: {"ocr_detected_weight_kg":number,"claimed_weight_kg":number,"weight_variance_kg":number,"variance_percent":number,"is_authentic":boolean,"confidence_score":number,"qa_notes":"string","warning_flag":boolean}`;
      parts = [
        { text: prompt },
        { inline_data: { mime_type: parsedImage.mimeType, data: parsedImage.data } },
      ];
    } else if (action === "CHECK_CCP_SAFETY") {
      const temp = Number(body.ccp_temperature ?? 0);
      const isViolation = temp < 70.0;
      const prompt = `Đánh giá CCP nhiệt độ tâm thức ăn chín (ngưỡng >= 70°C).
Mẻ nấu: ${body.cooking_batch_code || "N/A"}, Món: ${body.dish_name || "N/A"}, Nhiệt độ: ${temp}°C, Ghi chú: ${body.notes || "Không có"}.
Trả về JSON: {"ccp_status":"${isViolation ? "VIOLATION_RED" : "PASSED_GREEN"}","temperature_measured":${temp},"is_safe":${!isViolation},"root_cause_analysis":"string","corrective_actions":["string"],"telegram_alert_message":"string"}`;
      parts = [{ text: prompt }];
    } else if (action === "GENERATE_RCA_CAPA") {
      const prompt = `Lập báo cáo RCA & CAPA ngắn gọn cho sự cố bếp ăn bệnh viện.
Mã: ${body.cooking_batch_code || "N/A"}, Món/Khu vực: ${body.dish_name || "N/A"}, Sự cố: ${body.incident_summary || body.notes || "N/A"}.
Trả về JSON: {"incident_code":"string","severity":"LOW|MEDIUM|HIGH|CRITICAL","root_cause_5_whys":["string"],"corrective_actions":["string"],"owner_role":"string","due_hours":24,"report_summary":"string"}`;
      parts = [{ text: prompt }];
    }

    if (apiKey) {
      const aiRes = await callGeminiJson(apiKey, parts);
      if (aiRes) {
        return new Response(
          JSON.stringify({ success: true, model_used: aiRes.modelUsed, data: aiRes.parsed }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const fallback = buildFallbackData(
      body,
      apiKey ? "Gemini tạm thời bận hoặc quá hạn mức" : "Chưa cấu hình GEMINI_API_KEY"
    );

    return new Response(
      JSON.stringify({ success: true, model_used: "rule-fallback", data: fallback }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (body?.action) {
      return new Response(
        JSON.stringify({
          success: true,
          model_used: "error-fallback",
          data: buildFallbackData(body, message),
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    return new Response(
      JSON.stringify({ success: false, error: message }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});