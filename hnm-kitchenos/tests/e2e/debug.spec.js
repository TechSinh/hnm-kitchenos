import { test } from '@playwright/test';

test('DEBUG UI PATHS & SELECTORS', async ({ page }) => {
  const routes = ['/dashboard', '/ingredients', '/inventory', '/production', '/distribution', '/qa-traceability'];
  
  for (const r of routes) {
    console.log(`\n=============== ROUTE: ${r} ===============`);
    try {
      await page.goto(r, { waitUntil: 'networkidle', timeout: 15000 });
      console.log('URL actual:', page.url());
      
      const text = await page.locator('body').innerText();
      console.log('Body (300 chars):', text.slice(0, 300).replace(/\n+/g, ' | '));
      
      const tableRows = await page.locator('table tbody tr').count();
      console.log('Table rows:', tableRows);
      
      const cards = await page.locator('.card, .list-item, [role="row"]').count();
      console.log('Card/List count:', cards);
      
      const navText = await page.locator('nav, aside, [role="navigation"]').first().innerText().catch(() => 'NO NAV FOUND');
      console.log('Nav Text:', navText.slice(0, 150).replace(/\n+/g, ' | '));
      
    } catch (e) {
      console.log('ERROR:', e.message);
    }
  }
});