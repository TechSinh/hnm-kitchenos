import { test, expect } from '@playwright/test';
import { login, sb } from './helpers.js';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('M7.4 - Production Plan Persistence', () => {
  test('Ca H: Sửa plan → xóa localStorage → data vẫn còn từ Supabase', async ({ page }) => {
    const today = new Date().toISOString().slice(0, 10);

    // Cleanup + seed row để fill 999 thành UPDATE (trigger log 'planned_quantity')
    await sb.from('hnm_production_plans')
      .delete()
      .eq('plan_date', today)
      .eq('plan_type', 'GENERAL')
      .eq('item_id', 'rice_lunch');
    await sb.from('hnm_production_plans').insert({
      plan_date: today, plan_type: 'GENERAL', item_id: 'rice_lunch',
      planned_quantity: 100, unit_cost: 12000, attachments: []
    });

    await login(page, 'bep@hnm.vn');
    await page.goto('/b1-routing', { waitUntil: 'networkidle' });

    // Tab bar phải render trước khi click
    await page.waitForSelector('button:has-text("Lập kế hoạch")', { timeout: 15000 });

    // Click tab Lập kế hoạch — dùng locator + hasText (robust với ký tự &)
    await page.locator('button').filter({ hasText: 'Lập kế hoạch' }).first().click();
    await page.waitForTimeout(2000);

    // Verify tab Planning đã active — ô input dự trù phải xuất hiện
    await page.waitForSelector('input[type="number"]', { timeout: 10000 });

    // Sửa ô dự trù "Cơm trưa" = 999 — dùng text match cho row
    const riceRow = page.locator('tr').filter({ hasText: 'Cơm trưa' }).first();
    await riceRow.waitFor({ state: 'visible', timeout: 10000 });
    const planInput = riceRow.locator('input[type="number"]').first();
    await planInput.fill('999');
    await page.waitForTimeout(3000); // đợi auto-save effect + debounce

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
    expect(historyRows?.[0]?.new_value, 'History phải có row ghi new_value').toBeTruthy();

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

    // Reload + quay lại tab Planning
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    await page.waitForSelector('button:has-text("Lập kế hoạch")', { timeout: 15000 });
    await page.locator('button').filter({ hasText: 'Lập kế hoạch' }).first().click();
    await page.waitForTimeout(2000);

    // Verify data vẫn còn 999 (load từ Supabase)
    const riceRowAfter = page.locator('tr').filter({ hasText: 'Cơm trưa' }).first();
    await riceRowAfter.waitFor({ state: 'visible', timeout: 10000 });
    const planInputAfter = riceRowAfter.locator('input[type="number"]').first();
    await expect(planInputAfter, 'Plan phải persist sau khi xóa localStorage').toHaveValue('999');
  });
});