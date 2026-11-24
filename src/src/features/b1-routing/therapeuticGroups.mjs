export function normalizeStatus(status) {
  const value = String(status || '').toUpperCase();
  if (value === 'DELIVERED' || value === 'HOAN_THANH') return 'DELIVERED';
  if (value === 'PACKAGED' || value === 'PACKAGING') return 'PACKAGED';
  if (value === 'PREPARING' || value === 'PROCESSING') return 'PREPARING';
  return 'PENDING';
}

export function groupTherapeuticOrders(orders) {
  const grouped = new Map();
  for (const order of orders) {
    if (['CANCELLED', 'CANCELED'].includes(String(order.status || '').toUpperCase())) continue;

    const session = order.meal_session || 'Chưa phân buổi';
    const diet = order.diet_code || 'Bình thường';
    const batchId = order.production_batch_id || null;
    const key = batchId ? `THERAPEUTIC__${batchId}` : `UNLINKED__${JSON.stringify([session, diet])}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        key,
        session,
        diet,
        status: 'PENDING',
        productionBatchId: batchId,
        batchLinkMismatch: false,
        orders: [],
      });
    }
    grouped.get(key).orders.push(order);
  }

  const statusRank = { PENDING: 0, PREPARING: 1, PACKAGED: 2 };
  for (const group of grouped.values()) {
    const remaining = group.orders.map((order) => normalizeStatus(order.status))
      .filter((status) => status !== 'DELIVERED');
    group.status = remaining.length === 0
      ? 'DELIVERED'
      : remaining.reduce((lowest, status) => statusRank[status] < statusRank[lowest] ? status : lowest);
  }
  return [...grouped.values()].sort((a, b) =>
    `${a.session}${a.diet}`.localeCompare(`${b.session}${b.diet}`, 'vi')
  );
}
