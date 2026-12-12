import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('batch count drafts save observations but keep inventory adjustments locked', async () => {
  const source = await readFile(new URL('./StocktakeManager.tsx', import.meta.url), 'utf8');
  assert.match(source, /<button onClick=\{openNewStocktake\} disabled/);
  assert.match(source, /Chốt điều chỉnh đang khóa/);
  assert.match(source, /fn_create_stocktake_draft/);
  assert.match(source, /fn_save_stocktake_counts/);
  assert.match(source, /PGRST205/);
  assert.match(source, /20261109051000_inventory_count_contract_addenda_pos_recovery\.sql/);
  assert.match(source, /stocktakeSchemaUnavailable \|\| draftSaving/);
  assert.match(source, /tồn kho chưa bị điều chỉnh/);
  assert.doesNotMatch(source, /\.from\('stocktakes'\)\s*\.upsert/);
  assert.doesNotMatch(source, /\.from\('stocktake_details'\)\s*\.(?:delete|insert|update|upsert)/);
  assert.doesNotMatch(source, /\.from\('ingredients'\)\s*\.(?:insert|update|upsert|delete)/);
  assert.doesNotMatch(source, /fn_deduct_batches_fefo|fn_insert_inventory_batch/);
});

test('tồn lô chỉ để xem và không thay thế kiểm kê thực tế', async () => {
  const source = await readFile(new URL('./StocktakeManager.tsx', import.meta.url), 'utf8');
  assert.match(source, /loadCompletePages/);
  assert.match(source, /inventory_batches/);
  assert.match(source, /không phải kết quả kiểm kê thực tế hoặc điều chỉnh kho/);
  assert.doesNotMatch(source, /\.from\('inventory_batches'\)\s*\.(?:insert|update|upsert|delete)/);
});

test('gửi duyệt và duyệt phiếu đi qua RPC, có phân quyền và chặn bấm đúp', async () => {
  const source = await readFile(new URL('./StocktakeManager.tsx', import.meta.url), 'utf8');
  // Đi qua RPC, không ghi bảng trực tiếp
  assert.match(source, /rpc\('fn_submit_stocktake'/);
  assert.match(source, /rpc\('fn_approve_stocktake'/);
  // Phân quyền trên UI khớp rào chắn DB
  assert.match(source, /role === 'KHO' \|\| role === 'ADMIN' \|\| role === 'MANAGER'/);
  assert.match(source, /role === 'ADMIN' \|\| role === 'MANAGER' \|\| role === 'FINANCE' \|\| role === 'KETOAN'/);
  // Chặn bấm đúp
  assert.match(source, /if \(submitting \|\| approving\) return/);
  // Chỉ duyệt khi phiếu đã ở trạng thái SUBMITTED
  assert.match(source, /session\.status !== 'SUBMITTED'/);
  // Không tự điều chỉnh tồn kho ở client
  assert.doesNotMatch(source, /\.rpc\('fn_adjust_inventory'/);
});

test('chuyển WIP cũ bị khóa ở cả nút và hàm xử lý', async () => {
  const source = await readFile(new URL('./KitchenWIPManager.tsx', import.meta.url), 'utf8');
  assert.match(source, /const WIP_TRANSFER_AVAILABLE = false/);
  assert.match(source, /if \(!WIP_TRANSFER_AVAILABLE\)/);
  assert.match(source, /disabled=\{!WIP_TRANSFER_AVAILABLE \|\| isTransferring\}/);
});
