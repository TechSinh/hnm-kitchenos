const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("Thiếu VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY");
  process.exit(1);
}

const res = await fetch(`${url}/functions/v1/gemini-analyze`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${key}`,
    apikey: key,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    action: "CHECK_CCP_SAFETY",
    cooking_batch_code: "AUTO-CHECK",
    dish_name: "Thịt kho tàu",
    ccp_temperature: 64.5,
  }),
});

const data = await res.json();
if (!res.ok || !data.success) {
  console.error("Kiểm tra thất bại:", data);
  process.exit(1);
}

console.log("AI hoạt động tốt! Trạng thái:", data.data?.ccp_status);