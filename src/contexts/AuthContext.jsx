import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('VIEWER');
  const [loading, setLoading] = useState(true);

  const fetchUserRole = async (userId, currentUserEmail) => {
    try {
      // Ép cứng quyền ADMIN cho tài khoản quản trị của bạn
      if (currentUserEmail === 'phamtuansinh@gmail.com' || currentUserEmail === 'admin@hnm.vn') {
        setRole('ADMIN');
        return;
      }

      const rolePromise = supabase.rpc('get_user_role', { p_user_id: userId });
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000));
      
      const { data, error } = await Promise.race([rolePromise, timeoutPromise]);
      
      if (!error && data) {
        setRole(data);
      } else {
        setRole('VIEWER');
      }
    } catch (err) {
      console.warn("Không lấy được role, mặc định là VIEWER:", err);
      setRole('VIEWER');
    }
  };

  useEffect(() => {
    let isMounted = true;

    const initSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!isMounted) return;

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          await fetchUserRole(session.user.id, session.user.email);
        }
      } catch (err) {
        console.error("Lỗi khởi tạo session:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;
        
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          await fetchUserRole(session.user.id, session.user.email);
        } else {
          setRole('VIEWER');
        }
        setLoading(false);
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Hàm Đăng nhập chính thức
  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    
    // Kiểm tra ngay sau khi đăng nhập thành công
    if (data?.user?.email === 'phamtuansinh@gmail.com' || data?.user?.email === 'admin@hnm.vn') {
      setRole('ADMIN');
    }
    
    return data;
  };

  // Hàm Đăng xuất
  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
    } finally {
      setUser(null);
      setSession(null);
      setRole('VIEWER');
      localStorage.clear();
      window.location.href = '/login'; 
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, role, loading, signIn, login: signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);