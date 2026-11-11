// src/features/staff/useStaffData.js
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { syncStaffToProfiles } from '../../lib/staffDirectory';

export function useStaffData() {
  const [staffData, setStaffData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('staff').select('*').order('staff_code', { ascending: true });
      if (error) throw error;
      setStaffData(data || []);
      syncStaffToProfiles(data || []).catch(err => console.error('Lỗi đồng bộ:', err));
    } catch (error) {
      alert('Không thể tải danh sách nhân sự: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, []);

  const deleteStaff = async (id) => {
    if (!window.confirm('Xóa nhân sự này?')) return;
    const staff = staffData.find(i => i.id === id);
    try {
      const { error } = await supabase.from('staff').delete().eq('id', id);
      if (error) throw error;
      if (staff?.staff_code) {
        await syncStaffToProfiles([{ ...staff, status: 'inactive' }]);
      }
      fetchStaff();
    } catch (err) { alert('Lỗi: ' + err.message); }
  };

  const bulkDelete = async (ids) => {
    if (!ids.length) return;
    if (!window.confirm(`Xóa ${ids.length} nhân sự?`)) return;
    const deleted = staffData.filter(s => ids.includes(s.id));
    try {
      const { error } = await supabase.from('staff').delete().in('id', ids);
      if (error) throw error;
      await syncStaffToProfiles(deleted.map(s => ({ ...s, status: 'inactive' })));
      fetchStaff();
    } catch (err) { alert('Lỗi: ' + err.message); }
  };

  const bulkMarkPaid = async (ids) => {
    if (!ids.length) return;
    if (!window.confirm(`Đánh dấu ĐÃ THANH TOÁN cho ${ids.length} nhân sự?`)) return;
    try {
      const { error } = await supabase.from('staff').update({ payment_status: 'paid' }).in('id', ids);
      if (error) throw error;
      alert('Đã cập nhật!');
      fetchStaff();
    } catch (err) { alert('Lỗi: ' + err.message); }
  };

  const saveStaff = async (formData, editingId) => {
    if (!formData.full_name || !formData.full_name.trim()) {
      return { success: false, error: 'Vui lòng nhập Họ và Tên!' };
    }
    try {
      const { data: saved, error } = editingId
        ? await supabase.from('staff').update(formData).eq('id', editingId).select()
        : await supabase.from('staff').insert([formData]).select();
      if (error) throw error;
      
      await syncStaffToProfiles(Array.isArray(saved) ? saved : [saved]);
      fetchStaff();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  return { staffData, loading, fetchStaff, deleteStaff, bulkDelete, bulkMarkPaid, saveStaff };
}