/**
 * Module chuẩn hóa luồng Đổi món / Đổi nguyên liệu thay thế / Cảnh báo biến động
 * Dùng chung cho QA & Quản lý (máy tính), Tổ Bếp Bệnh lý (điện thoại) và Tổ Giao nhận Bệnh lý.
 */

export const CHANGE_TYPES = {
  DISH_SWAP: {
    code: 'DISH_SWAP',
    label: 'Đổi món ăn',
    shortLabel: 'ĐỔI MÓN',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300',
    pillClass: 'bg-purple-600 text-white',
  },
  INGREDIENT_SWAP: {
    code: 'INGREDIENT_SWAP',
    label: 'Đổi nguyên liệu / rau quả / cá thịt',
    shortLabel: 'ĐỔI NVL',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
    pillClass: 'bg-amber-600 text-white',
  },
  CANCEL_MEAL: {
    code: 'CANCEL_MEAL',
    label: 'Báo hủy suất (-)',
    shortLabel: 'BÁO HỦY',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
    pillClass: 'bg-rose-600 text-white',
  },
  ADD_MEAL: {
    code: 'ADD_MEAL',
    label: 'Báo bổ sung suất (+)',
    shortLabel: 'BỔ SUNG',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    pillClass: 'bg-emerald-600 text-white',
  },
};

export const SWAP_TAG_PREFIX = '[DOI_MON_HNM]';

export function encodeSwapReason({
  changeType = 'DISH_SWAP',
  fromItem = '',
  toItem = '',
  patientName = '',
  dietCode = '',
  note = '',
  sourceChannel = 'Zalo / Dinh dưỡng',
  isLateChange = false,
}) {
  const payload = {
    v: 1,
    changeType,
    fromItem: String(fromItem || '').trim(),
    toItem: String(toItem || '').trim(),
    patientName: String(patientName || '').trim(),
    dietCode: String(dietCode || '').trim(),
    note: String(note || '').trim(),
    sourceChannel: String(sourceChannel || 'Zalo / Dinh dưỡng').trim(),
    isLateChange: Boolean(isLateChange),
  };
  const summaryParts = [];
  if (payload.fromItem || payload.toItem) {
    summaryParts.push(`${payload.fromItem || 'Món cũ'} -> ${payload.toItem || 'Món thay thế'}`);
  }
  if (payload.patientName) summaryParts.push(`BN: ${payload.patientName}`);
  if (payload.dietCode) summaryParts.push(`Mã: ${payload.dietCode}`);
  if (payload.isLateChange) summaryParts.push('BÁO SÁT GIỜ / MUỘN');
  if (payload.note) summaryParts.push(payload.note);
  summaryParts.push(`Nguồn: ${payload.sourceChannel}`);

  return `${SWAP_TAG_PREFIX}${JSON.stringify(payload)} ${summaryParts.join(' · ')}`;
}

export function decodeChangeRecord(adj = {}) {
  const rawReason = String(adj.reason || '');
  const qty = Number(adj.quantity) || 0;
  const tagIdx = rawReason.indexOf(SWAP_TAG_PREFIX);

  if (tagIdx !== -1) {
    const afterTag = rawReason.slice(tagIdx + SWAP_TAG_PREFIX.length).trim();
    const jsonEndIdx = afterTag.indexOf('} ');
    if (jsonEndIdx !== -1) {
      const jsonStr = afterTag.slice(0, jsonEndIdx + 1);
      const humanTail = afterTag.slice(jsonEndIdx + 2).trim();
      try {
        const parsed = JSON.parse(jsonStr);
        const cType = parsed.changeType || (qty < 0 ? 'CANCEL_MEAL' : qty > 0 ? 'ADD_MEAL' : 'DISH_SWAP');
        const meta = CHANGE_TYPES[cType] || CHANGE_TYPES.DISH_SWAP;
        return {
          ...adj,
          changeType: cType,
          changeLabel: meta.label,
          shortLabel: meta.shortLabel,
          badgeClass: meta.badgeClass,
          pillClass: meta.pillClass,
          isSwap: cType === 'DISH_SWAP' || cType === 'INGREDIENT_SWAP',
          fromItem: parsed.fromItem || '',
          toItem: parsed.toItem || '',
          patientName: parsed.patientName || '',
          dietCode: parsed.dietCode || '',
          sourceChannel: parsed.sourceChannel || 'Zalo / Dinh dưỡng',
          isLateChange: Boolean(parsed.isLateChange),
          displayReason: humanTail || rawReason,
        };
      } catch {
        // fallback below
      }
    }
  }

  // Tự nhận diện các tin nhắn đổi món / đổi nguyên liệu tự do
  const lower = rawReason.toLowerCase();
  const looksLikeSwap =
    (qty === 0 && (lower.includes('đổi') || lower.includes('thay') || lower.includes('chuyển'))) ||
    ((lower.includes('đổi sang') || lower.includes('thay bằng') || lower.includes('chuyển sang')) && qty === 0);

  const cType = looksLikeSwap
    ? (lower.includes('rau') || lower.includes('cải') || lower.includes('quả') || lower.includes('cam') || lower.includes('chuối') || lower.includes('cá') || lower.includes('thịt') || lower.includes('su su')
        ? 'INGREDIENT_SWAP'
        : 'DISH_SWAP')
    : qty < 0
      ? 'CANCEL_MEAL'
      : 'ADD_MEAL';

  const meta = CHANGE_TYPES[cType] || CHANGE_TYPES.ADD_MEAL;
  const bnMatch = /BN:\s*([^·\n]+)/i.exec(rawReason);
  const codeMatch = /Mã:\s*([^·\n]+)/i.exec(rawReason);

  return {
    ...adj,
    changeType: cType,
    changeLabel: meta.label,
    shortLabel: meta.shortLabel,
    badgeClass: meta.badgeClass,
    pillClass: meta.pillClass,
    isSwap: cType === 'DISH_SWAP' || cType === 'INGREDIENT_SWAP',
    fromItem: '',
    toItem: '',
    patientName: bnMatch ? bnMatch[1].trim() : '',
    dietCode: codeMatch ? codeMatch[1].trim() : '',
    sourceChannel: 'QC / Dinh dưỡng',
    isLateChange: lower.includes('muộn') || lower.includes('sát giờ'),
    displayReason: rawReason,
  };
}
