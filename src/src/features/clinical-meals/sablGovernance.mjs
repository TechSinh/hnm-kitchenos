/**
 * @file sablGovernance.mjs
 * @description Quy tắc quản trị Tổ Suất ăn Bệnh lý (SABL):
 * 1. Kiểm tra Ma trận kỹ năng "Chia suất bệnh lý" (>= Cấp 2)
 * 2. Cảnh báo vượt định biên & Tự động lập Phiếu duyệt OT trước ca
 * 3. Tính toán KPI Chất lượng (20%) & KPI Tiến độ giao nhận (15%)
 */

import { supabase } from '../../lib/supabase';

// Định biên chuẩn Tổ SABL Bạch Mai CS2: 450 suất/ngày (ngưỡng cảnh báo OT +15% = 518 suất; ngày 18/11 có 521 suất sẽ tự kích hoạt)
export const SABL_STANDARD_CAPACITY = 450;
export const SABL_OT_SURGE_RATIO = 0.15;

/**
 * Kiểm tra điều kiện đứng ca độc lập: Kỹ năng "Chia suất bệnh lý" >= Cấp 2
 */
export async function checkSablSkillQualification(userId, userRole = '') {
  if (['ADMIN', 'CHEF', 'BEP_TRUONG'].includes(String(userRole).toUpperCase())) {
    return { qualified: true, level: 3, staffName: 'Quản lý / Bếp trưởng', requireSupervisor: false };
  }

  if (!userId) {
    return {
      qualified: false,
      level: 0,
      staffName: 'Chưa định danh',
      requireSupervisor: true,
      warning: 'Chưa xác định được bậc kỹ năng "Chia suất bệnh lý" (Yêu cầu >= Cấp 2 để đứng ca độc lập).',
    };
  }

  try {
    const { data, error } = await supabase
      .from('hnm_skill_matrix')
      .select('staff_name, skill_level, skill_name')
      .eq('user_id', userId)
      .ilike('skill_name', '%chia suất bệnh lý%')
      .maybeSingle();

    if (!error && data) {
      const level = Number(data.skill_level) || 0;
      return {
        qualified: level >= 2,
        level,
        staffName: data.staff_name || 'Nhân sự SABL',
        requireSupervisor: level < 2,
        warning:
          level < 2
            ? `Nhân sự ${data.staff_name || ''} mới đạt Cấp ${level}/3 kỹ năng "Chia suất bệnh lý". Cần Tổ trưởng/Bếp trưởng giám sát!`
            : '',
      };
    }
  } catch {
    // Fallback an toàn nếu bảng ma trận kỹ năng chưa đồng bộ bản ghi user_id
  }

  return {
    qualified: false,
    level: 1,
    staffName: 'Nhân sự ca trực',
    requireSupervisor: true,
    warning: 'Chưa có chứng nhận Kỹ năng "Chia suất bệnh lý" >= Cấp 2 trên Ma trận kỹ năng. Vui lòng xác nhận giám sát trước khi xuất/đóng khay.',
  };
}

/**
 * Đánh giá biến động suất ăn bệnh lý để kích hoạt Phiếu duyệt OT trước ca
 */
export function evaluateSablOvertimeSurge(totalActiveMeals, standardCapacity = SABL_STANDARD_CAPACITY) {
  const threshold = Math.ceil(standardCapacity * (1 + SABL_OT_SURGE_RATIO));
  const surgeCount = Math.max(0, totalActiveMeals - standardCapacity);
  const surgePercent = standardCapacity > 0 ? Math.round((surgeCount / standardCapacity) * 100) : 0;
  const isTriggered = totalActiveMeals > threshold;

  return {
    isTriggered,
    totalActiveMeals,
    standardCapacity,
    threshold,
    surgeCount,
    surgePercent,
    suggestedOtHours: surgeCount > 100 ? 3 : 2,
    reasonTemplate: `Biến động đột biến suất ăn bệnh viện ngày kế hoạch: ${totalActiveMeals}/${standardCapacity} suất (+${surgePercent}% vượt định biên Tổ SABL).`,
  };
}

/**
 * Gửi đề xuất Phiếu duyệt OT trước ca (liên kết QT-NS01 – QT-NS05)
 */
export async function submitSablOvertimeProposal({ planDate, totalMeals, surgePercent, otHours, userId }) {
  const payload = {
    request_date: planDate,
    department: 'Tổ Suất ăn Bệnh lý (SABL) - Bếp B1',
    reason_category: 'BIEN_DONG_SUAT_AN_BV',
    reason_detail: `Biến động đột biến suất ăn bệnh viện (${totalMeals} suất, tăng +${surgePercent}% so với định biên ${SABL_STANDARD_CAPACITY} suất/ngày). Đề xuất tăng cường ${otHours} giờ OT trước ca.`,
    requested_hours: otHours,
    requested_by: userId || null,
    status: 'PENDING_APPROVAL',
  };

  const { error } = await supabase.from('hnm_overtime_requests').insert([payload]);
  if (error) {
    // Lưu dự phòng vào nhật ký điều chỉnh nếu bảng OT đang chờ migration
    const fallback = await supabase.from('hnm_meal_adjustments').insert([
      {
        adjustment_date: planDate,
        department_name: 'Tổ SABL - Đề xuất OT',
        meal_type: `OT +${otHours}h`,
        quantity: totalMeals,
        reason: payload.reason_detail,
      },
    ]);
    if (fallback.error) throw new Error(error.message);
  }
  return payload;
}

/**
 * Tính toán KPI Chất lượng (Trọng số 20%) & KPI Tiến độ giao nhận (Trọng số 15%)
 */
export function calculateSablKpiMetrics(orders = [], deliveryRecords = []) {
  const activeOrders = orders.filter((o) => !['Cancelled', 'CANCELLED'].includes(o.status));
  const totalOrders = activeOrders.length;

  // 1. KPI Chất lượng & Định lượng (Mục tiêu 100%, Trọng số 20%)
  const recalledCount = deliveryRecords.filter((r) => r.status === 'RECALLED').length;
  const validQualityOrders = Math.max(0, totalOrders - recalledCount);
  const qualityRate = totalOrders > 0 ? Number(((validQualityOrders / totalOrders) * 100).toFixed(1)) : 100;

  // 2. KPI Tiến độ giao nhận đúng giờ (Mục tiêu 100%, Trọng số 15%)
  const deliveredOrders = activeOrders.filter((o) => ['Delivered', 'DELIVERED'].includes(o.status));
  const lateOrBreachedCount = deliveryRecords.filter((r) => r.sla_breached || r.status === 'RECALLED').length;
  const onTimeCount = Math.max(0, deliveredOrders.length - lateOrBreachedCount);
  const deliveryRate =
    deliveredOrders.length > 0
      ? Number(((onTimeCount / deliveredOrders.length) * 100).toFixed(1))
      : totalOrders > 0
      ? 0
      : 100;

  return {
    totalOrders,
    deliveredCount: deliveredOrders.length,
    recalledCount,
    qualityRate,
    qualityWeight: 20,
    deliveryRate,
    deliveryWeight: 15,
    hasFatalDefect: recalledCount > 0,
  };
}