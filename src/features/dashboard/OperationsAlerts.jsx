import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { vietnamDate } from '../../utils/vietnamDate.mjs';

export default function OperationsAlerts() {
  const { role } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [checks, setChecks] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  
  const canSeeIncidents = ['ADMIN', 'QA', 'CHEF', 'WAREHOUSE'].includes(role);
  const canSeeChecks = ['ADMIN', 'QA', 'WAREHOUSE'].includes(role);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const failures = [];
      
      if (canSeeIncidents) {
        const [incidentResult, updateResult] = await Promise.all([
          supabase.from('hnm_food_safety_incidents').select('id,location,description,status,reported_at').eq('status','EMERGENCY_ACTIVE'),
          supabase.from('hnm_food_safety_incident_updates').select('incident_id,note,created_at').order('created_at',{ ascending: false })
        ]);
        if (incidentResult.error || updateResult.error) failures.push(`Sự cố: ${(incidentResult.error || updateResult.error).message}`);
        else if (active) { setIncidents(incidentResult.data || []); setUpdates(updateResult.data || []); }
      }
      
      if (canSeeChecks) {
        const result = await supabase.from('hnm_storage_checks').select('location,check_date,shift').order('created_at',{ ascending: false }).limit(200);
        if (result.error) failures.push(`Nhật ký kho: ${result.error.message}`);
        else if (active) setChecks(result.data || []);
      }
      
      if (active) { setErrors(failures); setLoaded(true); }
    };
    
    load();
    const timer = setInterval(() => { setNow(Date.now()); load(); }, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [canSeeIncidents, canSeeChecks]);

  const today = vietnamDate();
  // ISO (2026-12-11) -> Việt Nam (11/12/2026) để hiển thị cho người vận hành
  const todayVN = today ? today.split('-').reverse().join('/') : '';
  const locations = [...new Set(checks.map(item => item.location))];

  if (!canSeeIncidents && !canSeeChecks) return null;

  return (
    <section className="mb-6 space-y-3 rounded-xl border bg-white p-5">
      <h2 className="font-bold text-slate-800">Sự cố an toàn thực phẩm &amp; ca kho</h2>
      <p className="text-sm text-slate-500">Số liệu cập nhật mỗi lần mở trang.</p>
      
      {!loaded && <p role="status">Đang tải dữ liệu vận hành…</p>}
      {errors.map(error => <p role="alert" key={error} className="text-red-700">{error}</p>)}
      
      {loaded && canSeeIncidents && !errors.some(error => error.startsWith('Sự cố:')) && (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">Sự cố khẩn cấp</h3>
            <Link
              className="max-md:min-h-11 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              to="/qa-incidents"
            >
              Xem sổ
            </Link>
          </div>
          {incidents.filter(item => item.status === 'EMERGENCY_ACTIVE').map(item => {
            const latest = updates.filter(entry => entry.incident_id === item.id).sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
            const overdue = now - Date.parse(latest?.created_at || item.reported_at) > 15 * 60000;
            return <p key={item.id} className={overdue ? 'text-red-700' : ''}>{item.location}: {item.description} — {overdue ? 'Quá 15 phút chưa cập nhật' : 'Đang theo dõi'}{latest && ` · ${latest.note}`}</p>;
          })}
          {!errors.length && incidents.filter(item => item.status === 'EMERGENCY_ACTIVE').length === 0 && <p className="text-sm">Không có sự cố khẩn cấp đang mở.</p>}
        </div>
      )}
      
      {loaded && canSeeChecks && !errors.some(error => error.startsWith('Nhật ký kho:')) && (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">Nhật ký kho ngày {todayVN}</h3>
            <Link
              className="max-md:min-h-11 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              to="/storage-monitor"
            >
              Ghi nhật ký
            </Link>
          </div>
          {locations.map(location => (
            <p key={location}>{location}: {['SHIFT_MORNING','SHIFT_AFTERNOON'].filter(shift => !checks.some(item => item.location === location && item.check_date === today && item.shift === shift)).map(shift => shift === 'SHIFT_MORNING' ? 'chưa thấy ca sáng' : 'chưa thấy ca chiều').join(', ') || 'đã thấy cả hai ca'}</p>
          ))}
          {!locations.length && <p className="text-sm">Chưa có kho/tủ trong danh sách nhật ký gần đây.</p>}
        </div>
      )}
    </section>
  );
}