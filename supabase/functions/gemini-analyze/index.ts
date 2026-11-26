import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GeminiRequest {
  action: "ANALYZE_LEFTOVER_VISION" | "CHECK_CCP_SAFETY" | "GENERATE_RCA_CAPA";
  image_base64?: string;
  file_type?: string;
  claimed_weight_kg?: number;
  dish_name?: string;
  ccp_temperature?: number;
  cooking_batch_code?: string;
  incident_summary?: string;
  notes?: string;
}

function parseBase64Image(
  rawBase64: string,
  fallbackMime = "image/jpeg"
): { mimeType: string; data: string } {
  const match = rawBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2].replace(/\s+/g, "") };
  }
  const cleanMime =
    fallbackMime && fallbackMime.startsWith("image/") ? fallbackMime : "image/jpeg";
  return { mimeType: cleanMime, data: rawBase64.replace(/\s+/g, "") };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(withoutFence);
  } catch {
    const start = withoutFence.indexOf("{");
    const end = withoutFence.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(withoutFence.slice(start, end + 1));
    }
    throw new Error("Phản hồi từ Gemini không phải JSON hợp lệ.");
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizeVisionResult(rawParsed: unknown, claimedWeight: number) {
  const obj = (rawParsed && typeof rawParsed === "object"
    ? rawParsed
    : {}) as Record<string, unknown>;

  const rawOcr = obj.ocr_detected_weight_kg;
  const ocrWeight =
    typeof rawOcr === "number" && Number.isFinite(rawOcr)
      ? round2(rawOcr)
      : typeof rawOcr === "string" && rawOcr.trim() !== "" && Number.isFinite(Number(rawOcr))
        ? round2(Number(rawOcr))
        : null;

  const confRaw = obj.confidence_score;
  const confidence =
    typeof confRaw === "number" && Number.isFinite(confRaw)
      ? Math.max(0, Math.min(1, confRaw))
      : 0;

  if (ocrWeight === null) {
    return {
      ocr_detected_weight_kg: null,
      claimed_weight_kg: claimedWeight,
      weight_variance_kg: null,
      variance_percent: null,
      is_authentic: false,
      confidence_score: confidence,
      qa_notes:
        typeof obj.qa_notes === "string" && obj.qa_notes.trim()
          ? obj.qa_notes.trim()
          : "Không đọc rõ số hoặc kim chỉ trên mặt cân. Cần kiểm tra lại ảnh.",
      warning_flag: true,
    };
  }

  const varianceKg = round2(ocrWeight - claimedWeight);
  const variancePercent =
    claimedWeight > 0 ? round2((varianceKg / claimedWeight) * 100) : ocrWeight === 0 ? 0 : 100;

  const isMismatch = Math.abs(varianceKg) >= 0.3 || Math.abs(variancePercent) >= 10;
  const warningFlag = Boolean(obj.warning_flag) || isMismatch || confidence < 0.5;
  const isAuthentic = !warningFlag && Boolean(obj.is_authentic ?? true);

  const baseNote =
    typeof obj.qa_notes === "string" && obj.qa_notes.trim()
      ? obj.qa_notes.trim()
      : `Mặt cân hiển thị ${ocrWeight} kg, khai báo ${claimedWeight} kg, chênh lệch ${varianceKg} kg (${variancePercent}%).`;

  const noteWithVariance = baseNote.includes(`${ocrWeight}`)
    ? baseNote
    : `Mặt cân đọc được ${ocrWeight} kg (khai báo ${claimedWeight} kg, lệch ${varianceKg} kg / ${variancePercent}%). ${baseNote}`;

  return {
    ocr_detected_weight_kg: ocrWeight,
    claimed_weight_kg: claimedWeight,
    weight_variance_kg: varianceKg,
    variance_percent: variancePercent,
    is_authentic: isAuthentic,
    confidence_score: confidence > 0 ? confidence : 0.8,
    qa_notes: noteWithVariance,
    warning_flag: warningFlag,
  };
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
      ocr_detected_weight_kg: null,
      claimed_weight_kg: claimed,
      weight_variance_kg: null,
      variance_percent: null,
      is_authentic: false,
      confidence_score: 0,
      qa_notes: `Chế độ dự phòng quy tắc nội bộ (${reason}). Đề nghị QA đối chiếu trực tiếp ảnh mặt cân.`,
      warning_flag: true,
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
): Promise<{ parsed: unknown; modelUsed: string } | { lastError: string }> {
  const models = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-2.5-flash"];
  const errors: string[] = [];

  for (const modelName of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);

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
        const errText = await res.text().catch(() => "");
        errors.push(`${modelName} -> HTTP ${res.status}: ${errText.slice(0, 160)}`);
        if (res.status === 429 || res.status >= 500) {
          await sleep(500);
        }
        continue;
      }

      const jsonResp = await res.json();
      const textOut = jsonResp?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textOut) {
        errors.push(`${modelName} -> Không có nội dung candidates trả về`);
        continue;
      }

      const parsed = extractJsonObject(textOut);
      return { parsed, modelUsed: modelName };
    } catch (err) {
      errors.push(`${modelName} -> ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { lastError: errors.join(" | ") || "Không thể kết nối tới Gemini API" };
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
    const claimedWeight = Number(body.claimed_weight_kg ?? 0);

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
      const parsedImage = parseBase64Image(body.image_base64, body.file_type);
      const prompt = `Bạn là hệ thống QA đối soát cân đồng hồ cơ/điện tử cho bếp ăn bệnh viện (HNM KitchenOS).
Hãy thực hiện ĐỘC LẬP 3 bước sau để đọc khối lượng (kg) hiển thị trên mặt cân trong ảnh, KHÔNG phụ thuộc số khai báo:
Bước 1: Xác định tâm mặt đồng hồ và đầu mũi kim chỉ (thường là kim đỏ), hoặc màn hình số nếu là cân điện tử.
Bước 2: Xác định hai mốc số lớn/chẵn kề hai bên đầu kim trên vòng chia (ví dụ 0 và 2, hoặc 6 và 8, hoặc 8 và 10).
Bước 3: Đếm số vạch chia nhỏ (trên cân đồng hồ 60 kg phổ biến, mỗi khoảng 2 kg có 10 vạch nhỏ nên mỗi vạch nhỏ = 0.2 kg) tính từ mốc số thấp hơn theo chiều kim đồng hồ đến đúng đầu kim.
Nếu mặt cân bị khay che khuất, bị mờ hoặc không xác định rõ vị trí kim/số, hãy trả về ocr_detected_weight_kg: null và warning_flag: true.

Trả về đúng 1 JSON object theo mẫu:
{"ocr_detected_weight_kg":number|null,"confidence_score":number,"qa_notes":"string","warning_flag":boolean}`;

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
      if ("parsed" in aiRes) {
        const finalData =
          action === "ANALYZE_LEFTOVER_VISION"
            ? normalizeVisionResult(aiRes.parsed, claimedWeight)
            : aiRes.parsed;
        return new Response(
          JSON.stringify({ success: true, model_used: aiRes.modelUsed, data: finalData }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const fallback = buildFallbackData(body, aiRes.lastError);
      return new Response(
        JSON.stringify({
          success: true,
          model_used: "rule-fallback",
          gemini_error: aiRes.lastError,
          data: fallback,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const fallback = buildFallbackData(body, "Chưa cấu hình GEMINI_API_KEY");
    return new Response(
      JSON.stringify({
        success: true,
        model_used: "rule-fallback",
        gemini_error: "Chưa cấu hình GEMINI_API_KEY",
        data: fallback,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (body?.action) {
      return new Response(
        JSON.stringify({
          success: true,
          model_used: "error-fallback",
          gemini_error: message,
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