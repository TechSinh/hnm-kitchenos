import { afterEach, describe, expect, it, vi } from 'vitest';
import { confirmAction, promptAction } from './ConfirmDialog';

describe('promptAction khi chưa gắn ConfirmHost', () => {
  it('trả chuỗi đã cắt khoảng trắng', async () => {
    vi.stubGlobal('window', { prompt: vi.fn().mockReturnValue('  Hàng hỏng  ') });
    await expect(promptAction({ title: 'Lý do?', label: 'Lý do' })).resolves.toBe('Hàng hỏng');
  });

  it('trả null khi hủy, hoặc khi bắt buộc mà để trống', async () => {
    vi.stubGlobal('window', { prompt: vi.fn().mockReturnValue(null) });
    await expect(promptAction({ title: 'Lý do?', label: 'Lý do' })).resolves.toBeNull();
    vi.stubGlobal('window', { prompt: vi.fn().mockReturnValue('   ') });
    await expect(promptAction({ title: 'Lý do?', label: 'Lý do' })).resolves.toBeNull();
  });

  it('trả null khi giá trị không qua validate', async () => {
    vi.stubGlobal('window', { prompt: vi.fn().mockReturnValue('abc') });
    await expect(promptAction({ title: 'Gõ XOA TAT CA', label: 'x', validate: (v) => (v === 'XOA TAT CA' ? null : 'sai') })).resolves.toBeNull();
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('confirmAction khi chưa gắn ConfirmHost', () => {
  it('quay về window.confirm với câu hỏi dạng chuỗi và trả đúng kết quả', async () => {
    const nativeConfirm = vi.fn().mockReturnValue(true);
    vi.stubGlobal('window', { confirm: nativeConfirm });
    await expect(confirmAction('Xóa phiếu này?')).resolves.toBe(true);
    expect(nativeConfirm).toHaveBeenCalledWith('Xóa phiếu này?');
  });

  it('trả false khi người dùng từ chối', async () => {
    vi.stubGlobal('window', { confirm: vi.fn().mockReturnValue(false) });
    await expect(confirmAction('Xóa phiếu này?')).resolves.toBe(false);
  });

  it('ghép tiêu đề và mô tả khi nhận object', async () => {
    const nativeConfirm = vi.fn().mockReturnValue(true);
    vi.stubGlobal('window', { confirm: nativeConfirm });
    await confirmAction({ title: 'Hủy phiếu?', description: 'Tồn kho sẽ được hoàn lại.' });
    expect(nativeConfirm).toHaveBeenCalledWith('Hủy phiếu?\nTồn kho sẽ được hoàn lại.');
  });
});
