import { test, expect } from '@playwright/test';
import { login, sb } from './helpers.js';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('M7.4 - Production Plan Persistence', () => {
  test('Ca H: Sửa plan → xóa localStorage → data vẫn còn từ Supabase', async ({ page }) => {
    const today = new Date().toISOString().slice(0, 10);

    // Cleanup trước test — tránh data cũ gây nhiễu
    await sb.from('hnm_production_plans')
      .delete()
      .eq('plan_date', today)
      .eq('plan_type', 'GENERAL')
      .eq('item_id', 'rice_lunch');

    await login(page, 'bep@hnm.vn');
    await page.goto('/kitchen-production', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);

    // Vào tab Lập kế hoạch
    await page.getByRole('button', { name: /Lập kế hoạch & Dự toán/i }).click();
    await page.waitForTimeout(1500);

    // Sửa ô dự trù "Cơm trưa" = 999
    const riceRow = page.locator('tr').filter({ hasText: 'Cơm trưa' });
    const planInput = riceRow.locator('input[type="number"]').first();
    await planInput.fill('999');
    await page.waitForTimeout(2500); // đợi auto-save effect

    // Verify Supabase đã lưu
    const { data: planRow } = await sb.from('hnm_production_plans')
      .select('planned_quantity')
      .eq('plan_date', today)
      .eq('plan_type', 'GENERAL')
      .eq('item_id', 'rice_lunch')
      .maybeSingle();
    expect(Number(planRow?.planned_quantity), 'Plan phải lưu = 999 trên Supabase').toBe(999);

    // Verify audit history
    const { data: historyRows } = await sb.from('hnm_production_plan_history')
      .select('field_changed, new_value')
      .eq('plan_date', today)
      .eq('plan_type', 'GENERAL')
      .eq('item_id', 'rice_lunch')
      .eq('field_changed', 'planned_quantity')
      .order('changed_at', { ascending: false })
      .limit(1);
    expect(historyRows?.[0]?.new_value, 'History phải ghi new_value = 999').toBeTruthy();

    // Xóa localStorage plan keys (giả lập user xóa cache — giữ auth session)
    await page.evaluate(() => {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('hnm-production-plan-') || key.startsWith('hnm-production-cost-'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    });

    // Reload
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    await page.getByRole('button', { name: /Lập kế hoạch & Dự toán/i }).click();
    await page.waitForTimeout(1500);

    // Verify data vẫn còn 999 (load từ Supabase, không phải localStorage)
    const riceRowAfter = page.locator('tr').filter({ hasText: 'Cơm trưa' });
    const planInputAfter = riceRowAfter.locator('input[type="number"]').first();
    await expect(planInputAfter, 'Plan phải persist sau khi xóa localStorage').toHaveValue('999');
  });
});