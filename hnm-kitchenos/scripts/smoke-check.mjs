const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("Thiếu VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY");
  process.exit(1);
}

const payload = {
  action: "CHECK_CCP_SAFETY",
  cooking_batch_code: "AUTO-CHECK",
  dish_name: "Thịt kho tàu",
  ccp_temperature: 64.5,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let lastStatus = 0;
let lastResult = null;

for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const res = await fetch(`${url}/functions/v1/gemini-analyze`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        apikey: key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    lastStatus = res.status;
    const rawText = await res.text();
    try {
      lastResult = JSON.parse(rawText);
    } catch {
      lastResult = { raw: rawText };
    }

    if (res.ok && lastResult?.success && lastResult?.data?.ccp_status) {
      console.log(
        "AI hoạt động tốt! Trạng thái:",
        lastResult.data.ccp_status,
        "| Model:",
        lastResult.model_used || "unknown"
      );
      process.exit(0);
    }

    if (attempt < 3) {
      await sleep(1500 * attempt);
      continue;
    }
  } catch (err) {
    lastResult = { error: err?.message || String(err) };
    if (attempt < 3) {
      await sleep(1500 * attempt);
      continue;
    }
  }
}

console.error("Kiểm tra thất bại:", { status: lastStatus, response: lastResult });
process.exit(1);