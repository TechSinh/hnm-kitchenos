import { useEffect, useRef } from 'react';

export function usePOSShortcuts({ onSearchFocus, onCheckout, onClearCart }) {
  const searchRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // F2: Focus vào ô tìm kiếm
      if (e.key === 'F2') {
        e.preventDefault();
        if (searchRef.current) searchRef.current.focus();
      }
      // F9: Thanh toán
      if (e.key === 'F9') {
        e.preventDefault();
        onCheckout();
      }
      // Esc: Xóa giỏ hàng
      if (e.key === 'Escape') {
        e.preventDefault();
        onClearCart();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCheckout, onClearCart]);

  return { searchRef };
}