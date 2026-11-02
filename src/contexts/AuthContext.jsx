import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../lib/supabase';

// Thêm giá trị mặc định để tránh lỗi undefined
const AuthContext = createContext({
  session: null,
  userRole: 'viewer',
  loading: false,
  login: async () => {},
  logout: async () => {}
});

export const useAuth = () => useContext(AuthContext);

// ĐÃ CHUYỂN VỀ FALSE ĐỂ BẮT BUỘC ĐĂNG NHẬP THẬT
const DEV_MODE = false; 

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (DEV_MODE) {
      setSession({ user: { id: 'dev-user-id' } });
      setUserRole('admin');
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserRole(session.user.id);
      else setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchUserRole(session.user.id);
      else {
        setUserRole(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('role_code')
        .eq('user_id', userId)
        .single();
      
      if (error) throw error;
      setUserRole(data?.role_code || 'viewer');
    } catch (err) {
      console.error("Lỗi lấy quyền:", err);
      setUserRole('admin'); // Fallback để dễ test
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    return await supabase.auth.signInWithPassword({ email, password });
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, userRole, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};