import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

export default function MartCatalog() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data, error: failure } = await supabase.from('products').select('*').order('name');
        if (failure) throw failure;
        if (active) setProducts(data || []);
      } catch (failure) {
        if (active) setError(failure.message || 'Không thể tải danh mục sản phẩm.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi-VN');
    return products.filter(product => `${product.name || product.product_name || ''} ${product.sku || ''}`.toLocaleLowerCase('vi-VN').includes(query));
  }, [products, search]);

  return <div className="mx-auto max-w-6xl space-y-5 pb-10">
    <header className="rounded-2xl bg-slate-900 p-6 text-white">
      <h1 className="text-2xl font-bold">POS siêu thị T1</h1>
      <p className="mt-2 text-sm text-slate-300">Danh mục hàng hóa được đọc từ danh mục sản phẩm tổng.</p>
    </header>
    <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Tạm khóa bán hàng tại T1: hệ thống chưa có RPC giao dịch sản phẩm và xác nhận thiết bị T1 an toàn. Danh mục chỉ để xem, không phải quầy thanh toán.</p>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="text-sm font-semibold">Tìm hàng hóa <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Tên hoặc mã hàng" className="ml-2 rounded-lg border border-slate-300 px-3 py-2" /></label>
      <Link to="/products" className="text-sm font-semibold text-blue-700 underline">Quản lý danh mục sản phẩm</Link>
    </div>
    {loading ? <p role="status">Đang tải danh mục…</p> : error ? <p role="alert" className="text-red-700">Không tải được danh mục: {error}</p> : filtered.length === 0 ? <p className="rounded-xl border bg-white p-5 text-slate-600">Không tìm thấy sản phẩm.</p> :
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Mã</th><th className="p-3">Sản phẩm</th><th className="p-3">Đơn vị</th><th className="p-3 text-right">Giá bán</th></tr></thead>
        <tbody>{filtered.map(product => <tr key={product.id || product.product_id} className="border-t hover:bg-slate-50"><td className="p-3">{product.sku || '—'}</td><td className="p-3 font-semibold">{product.name || product.product_name || 'Chưa có tên'}</td><td className="p-3">{product.unit || '—'}</td><td className="p-3 text-right">{product.price == null || !Number.isFinite(Number(product.price)) ? 'Chưa có giá' : `${Number(product.price).toLocaleString('vi-VN')} đ`}</td></tr>)}</tbody>
      </table></div>}
  </div>;
}
