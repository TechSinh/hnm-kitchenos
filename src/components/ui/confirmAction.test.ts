import { afterEach, describe, expect, it, vi } from 'vitest';
import { confirmAction } from './ConfirmDialog';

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
