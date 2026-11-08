export const supplierPriceWriteBlockedMessage =
  'Chỉ TQL_DU_AN hoặc KE_TOAN_DU_AN được thêm, sửa, xóa đơn giá nhà cung cấp.';

export async function assertSupplierPriceWriteAvailable(client) {
  const { data, error } = await client.rpc('fn_can_manage_supplier_prices');
  if (error) throw new Error(`Không xác minh được quyền đơn giá NCC: ${error.message}`);
  if (data !== true) throw new Error(supplierPriceWriteBlockedMessage);
}
