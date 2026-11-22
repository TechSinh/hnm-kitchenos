import * as XLSX from 'xlsx';
import { toast } from 'sonner';

export const exportDashboardExcel = (stats, rangeLabel) => {
  try {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Tổng quan
    const wsOverview = XLSX.utils.json_to_sheet([
      { 'Chỉ số': 'Doanh thu', 'Giá trị (VNĐ)': stats.revenue || 0 },
      { 'Chỉ số': 'Tiền thực thu', 'Giá trị (VNĐ)': stats.collected || 0 },
      { 'Chỉ số': 'Bệnh viện nợ (B2B)', 'Giá trị (VNĐ)': stats.b2b_outstanding || 0 },
      { 'Chỉ số': 'Đã thu B2B', 'Giá trị (VNĐ)': stats.b2b_paid || 0 },
      { 'Chỉ số': 'Tổng chi phí (Food Cost)', 'Giá trị (VNĐ)': stats.food_cost || 0 },
      { 'Chỉ số': 'Tỷ lệ giá vốn (%)', 'Giá trị': ((stats.food_cost_ratio || 0) * 100).toFixed(1) + '%' },
    ]);
    XLSX.utils.book_append_sheet(wb, wsOverview, 'Tổng quan');

    // Sheet 2: Top Món
    if (stats.top_dishes?.length) {
      const wsDishes = XLSX.utils.json_to_sheet(stats.top_dishes.map(d => ({
        'Tên món': d.dish_name,
        'Doanh thu (VNĐ)': d.total_revenue,
        'Lãi gộp (VNĐ)': d.gross_profit
      })));
      XLSX.utils.book_append_sheet(wb, wsDishes, 'Top Món Ăn');
    }

    // Sheet 3: Nhân viên
    if (stats.staff_performance?.length) {
      const wsStaff = XLSX.utils.json_to_sheet(stats.staff_performance.map(s => ({
        'Tên nhân viên': s.staff_name,
        'Món đã nấu': s.total_dishes,
        'Doanh thu mang lại (VNĐ)': s.total_revenue
      })));
      XLSX.utils.book_append_sheet(wb, wsStaff, 'Hiệu suất Nhân viên');
    }

    XLSX.writeFile(wb, `Bao_cao_Chu_tich_${rangeLabel.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.xlsx`);
    toast.success('Đã xuất file Excel thành công!');
  } catch (err) {
    console.error(err);
    toast.error('Lỗi khi xuất Excel: ' + err.message);
  }
};