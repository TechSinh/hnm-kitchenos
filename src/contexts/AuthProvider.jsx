import { useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { loadCloudRole, signInWithSupabase } from '../features/auth/cloudAuth.mjs';
import { AuthContext } from './authContextValue';

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('VIEWER');
  const [roleError, setRoleError] = useState('');
  const [loading, setLoading] = useState(true);
  const roleRequest = useRef(0);
  const sessionRef = useRef(null);

  const refreshRole = async () => {
    if (!sessionRef.current?.user) throw new Error('Không có phiên đăng nhập.');
    const request = ++roleRequest.current;
    setRole('VIEWER');
    setRoleError('');
    try {
      const nextRole = await loadCloudRole(supabase);
      if (request === roleRequest.current) setRole(nextRole);
    } catch (error) {
      console.error('Không lấy được quyền từ Supabase:', error);
      if (request === roleRequest.current) setRoleError('Không tải được phân quyền từ Supabase. Quyền thao tác đang bị hạn chế.');
    }
  };

  useEffect(() => {
    let active = true;
    let timer;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      const userChanged = sessionRef.current?.user?.id !== nextSession?.user?.id;
      const request = ++roleRequest.current;
      clearTimeout(timer);
      sessionRef.current = nextSession;
      setSession(nextSession);
      setRoleError('');
      if (!nextSession?.user) {
        setRole('VIEWER');
        setLoading(false);
        return;
      }
      // Giữ màn hình đang nhập khi Auth xác nhận lại cùng tài khoản sau khi chọn file.
      if (userChanged) {
        setRole('VIEWER');
        setLoading(true);
      }
      // Tránh gọi Supabase trong callback khóa phiên của Auth.
      timer = setTimeout(async () => {
        try {
          const nextRole = await loadCloudRole(supabase);
          if (active && request === roleRequest.current) setRole(nextRole);
        } catch (error) {
          console.error('Không lấy được quyền từ Supabase:', error);
          if (active && request === roleRequest.current) {
            setRole('VIEWER');
            setRoleError('Không tải được phân quyền từ Supabase. Quyền thao tác đang bị hạn chế.');
          }
        } finally {
          if (active && request === roleRequest.current) setLoading(false);
        }
      }, 0);
    });
    return () => {
      active = false;
      roleRequest.current += 1;
      sessionRef.current = null;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const signIn = (email, password) => signInWithSupabase(supabase, isSupabaseConfigured, email, password);

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, session, role, roleError, loading, signIn, login: signIn, signOut, refreshRole }}>
      {children}
    </AuthContext.Provider>
  );
};
