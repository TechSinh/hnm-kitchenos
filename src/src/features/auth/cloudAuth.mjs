export async function signInWithSupabase(client, configured, email, password) {
  if (!configured) throw new Error('Thiếu cấu hình Supabase. Liên hệ quản trị viên.');
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (!data?.session || !data.user) throw new Error('Supabase không trả về phiên đăng nhập hợp lệ.');
  return data;
}

export async function loadCloudRole(client, timeoutMs = 10000) {
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Hết thời gian tải phân quyền.')), timeoutMs);
    });
    const { data, error } = await Promise.race([client.rpc('get_user_role'), timeout]);
    if (error) throw error;
    if (typeof data !== 'string' || !data.trim()) throw new Error('Máy chủ không trả về vai trò hợp lệ.');
    return data;
  } finally {
    clearTimeout(timer);
  }
}
