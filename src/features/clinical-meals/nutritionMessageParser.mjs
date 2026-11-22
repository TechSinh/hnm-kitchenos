import { HOSPITAL_DEPARTMENTS, CLINICAL_MEAL_SESSIONS, parseHospitalDietCode } from './hospitalDietCatalog.mjs';

const DEPARTMENT_ORDER = HOSPITAL_DEPARTMENTS.map((d) => d.name);

const PATIENT_TAIL_STOP_PATTERN =
  /\b(học|do|vì|bởi|ra viện|xuất viện|nhập viện|chuyển khoa|chuyển viện|mổ|phẫu thuật|nhịn|cắt ăn|báo hủy|hủy|bổ sung|thêm|đổi|sang|thành|từ|ngày|bữa|sáng|trưa|chiều|tối|phụ|khoa|giường|buồng)\b/i;

export const stripDiacritics = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');

export const normalizeVietnameseName = (str) =>
  stripDiacritics(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const matchHospitalDepartment = (rawDept, fallbackDept) => {
  if (!rawDept) return fallbackDept && fallbackDept !== 'ALL' ? fallbackDept : DEPARTMENT_ORDER[0];
  const clean = String(rawDept).trim().toLowerCase();
  const exact = HOSPITAL_DEPARTMENTS.find((d) => d.name.toLowerCase() === clean);
  if (exact) return exact.name;
  const partial = HOSPITAL_DEPARTMENTS.find(
    (d) => d.name.toLowerCase().includes(clean) || clean.includes(d.name.replace(' (CSNB)', '').toLowerCase())
  );
  return partial ? partial.name : String(rawDept).trim();
};

export const inferSessionsFromText = (str, fallback = 'SESSION_05') => {
  const low = stripDiacritics(str).toLowerCase();
  const parts = low.split(/[^a-z]+/);
  const found = [];
  if (parts.includes('sang')) found.push('SESSION_01');
  if (parts.includes('trua')) found.push('SESSION_03');
  if (parts.includes('chieu')) found.push('SESSION_05');
  if (parts.includes('toi')) found.push('SESSION_06');
  if (found.length > 0) return found;

  const hourMatch = low.match(/(\d{1,2})\s*(?:h|giờ|gio)/);
  if (hourMatch) {
    const h = parseInt(hourMatch[1], 10);
    if (h <= 7) return ['SESSION_01'];
    if (h <= 10) return ['SESSION_02'];
    if (h <= 13) return ['SESSION_03'];
    if (h <= 16) return ['SESSION_04'];
    if (h <= 19) return ['SESSION_05'];
    return ['SESSION_06'];
  }
  return [fallback];
};

export const inferDepartmentFromText = (str, fallback = '') => {
  const raw = String(str || '').trim();
  if (!raw) return fallback;
  const lower = raw.toLowerCase();

  const rules = [
    [/hstc|hồi sức|chống độc|cấp cứu/i, /hồi sức|chống độc/i],
    [/nội tiết/i, /nội tiết/i],
    [/tim mạch/i, /tim mạch/i],
    [/thần kinh/i, /thần kinh/i],
    [/\bmắt\b/i, /mắt/i],
  ];
  for (const [pattern, deptRe] of rules) {
    if (pattern.test(lower)) {
      const found = HOSPITAL_DEPARTMENTS.find((d) => deptRe.test(d.name));
      if (found) return found.name;
    }
  }
  for (const d of HOSPITAL_DEPARTMENTS) {
    const shortName = d.name.replace(/\s*\(CSNB\)/i, '').replace(/^Khoa\s+/i, '').trim().toLowerCase();
    if (shortName && lower.includes(shortName)) return d.name;
  }
  return fallback;
};

export const cleanNutritionPatientName = (rawName, matchedOrderName = '') => {
  if (matchedOrderName && String(matchedOrderName).trim()) {
    return String(matchedOrderName).trim().replace(/\s+/g, ' ').toUpperCase();
  }

  let s = String(rawName || '')
    .replace(/\(\s*\d+\s*suất\s*\)/gi, '')
    .replace(/\b\d+\s*bữa\b.*$/i, '')
    .replace(/\bbữa\b.*$/i, '')
    .replace(/^(?:của\s*)?(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*/i, '')
    .replace(/^(?:và|cùng)\s+/i, '')
    .replace(/^(?:0?\d+\s*)+/, '')
    .replace(/^[\s:.\-–—]+/, '')
    .split(/[.;()\n\r\-–—]/)[0]
    .trim()
    .replace(/^\d+/, '')
    .trim();

  const stopMatch = PATIENT_TAIL_STOP_PATTERN.exec(s);
  if (stopMatch && stopMatch.index > 0) {
    s = s.slice(0, stopMatch.index).trim();
  }

  const words = s.split(/\s+/).filter(Boolean);
  if (words.length > 5) {
    s = words.slice(0, 5).join(' ');
  }

  return s.replace(/\s+/g, ' ').toUpperCase();
};

export const buildDefaultTelegramSummary = ({
  modeTitle,
  dept,
  sessionLabel,
  orderDateStr,
  ticketNumber,
  totalMeals,
  detailSummary,
}) =>
  `📌 *BIẾN ĐỘNG / BỔ SUNG SUẤT ĂN (${modeTitle})*\n` +
  `🏥 *Khoa:* ${dept || 'Theo danh sách BN'}\n` +
  `📅 *Ngày ăn:* ${orderDateStr} · *Khung:* ${sessionLabel || 'Chuẩn HIS'}\n` +
  `🧾 *Số phiếu:* \`${ticketNumber || 'ZALO-DD'}\`\n` +
  `🍽️ *Biến động ròng:* *${totalMeals > 0 ? `+${totalMeals}` : totalMeals} suất*\n` +
  `📝 *Chi tiết:* ${detailSummary || 'Cập nhật trực tiếp vào bảng y lệnh & Bếp B1'}`;

const extractBirthYearFromOrder = (order) => {
  const rawDob = String(order?.date_of_birth || order?.dob || '').trim();
  const m = rawDob.match(/(19\d{2}|20\d{2})/);
  return m ? m[1] : '';
};

export const findMatchingOrderForPatient = (
  dateMeals,
  patientName,
  sessionCode,
  dietPrefix,
  hintDept,
  hintBirthYear = '',
  targetOrderDate = ''
) => {
  const normTarget = normalizeVietnameseName(patientName);
  if (!normTarget) return { order: null, matchCount: 0, totalPatientRows: 0 };

  // Chỉ chấp nhận khớp tên chuẩn hóa tuyệt đối để gõ sai tên không bao giờ ra Ok
  const exactNameRows = (dateMeals || []).filter((m) => {
    if (m.isAggregated) return false;
    if (targetOrderDate && m.order_date && m.order_date !== targetOrderDate) return false;
    return normalizeVietnameseName(m.patient_name) === normTarget;
  });

  if (!exactNameRows.length) return { order: null, matchCount: 0, totalPatientRows: 0 };

  const cleanDietPrefix = String(dietPrefix || '').toUpperCase().replace(/-.*/, '');

  const matchedCandidates = exactNameRows.filter((m) => {
    if (Number(m.quantity || 0) <= 0) return false;
    const sessOk = !sessionCode || m.meal_session === sessionCode;
    const dietOk =
      !cleanDietPrefix ||
      String(m.hospital_diet_code || m.diet_code || '')
        .toUpperCase()
        .startsWith(cleanDietPrefix);
    const deptOk = !hintDept || !m.dept || m.dept === hintDept;
    const dobOk = !hintBirthYear || extractBirthYearFromOrder(m) === String(hintBirthYear);
    return sessOk && dietOk && deptOk && dobOk;
  });

  if (!matchedCandidates.length) {
    return { order: null, matchCount: 0, totalPatientRows: exactNameRows.length };
  }

  const sorted = [...matchedCandidates].sort((a, b) => {
    const score = (m) => {
      let s = 0;
      if (sessionCode && m.meal_session === sessionCode) s += 25;
      if (cleanDietPrefix && String(m.hospital_diet_code || '').toUpperCase().startsWith(cleanDietPrefix)) s += 20;
      if (hintDept && m.dept === hintDept) s += 15;
      if (hintBirthYear && extractBirthYearFromOrder(m) === String(hintBirthYear)) s += 10;
      return s;
    };
    return score(b) - score(a);
  });

  return {
    order: sorted[0],
    matchCount: matchedCandidates.length,
    totalPatientRows: exactNameRows.length,
  };
};

export const parseNutritionMessageRows = ({
  rawText,
  dateMeals,
  orderDate,
  orderDateFormatted,
  filterDept,
  filterSession,
  defaultSessionCode = 'SESSION_05',
}) => {
  const raw = String(rawText || '').trim();
  if (!raw) {
    return { error: 'Vui lòng dán tin nhắn báo hủy / bổ sung từ phòng Dinh Dưỡng.' };
  }

  const globalDeptHint = inferDepartmentFromText(raw, filterDept !== 'ALL' ? filterDept : '');
  const defaultSession = inferSessionsFromText(raw, filterSession !== 'ALL' ? filterSession : defaultSessionCode)[0];
  const isIncrease = /bổ sung|thêm|\+/i.test(raw);
  const actionType = isIncrease ? 'INCREASE' : 'DECREASE';

  let body = raw;
  const colonIdx = raw.indexOf(':');
  if (colonIdx !== -1 && /khoa|hủy|bổ sung|bữa/i.test(raw.slice(0, colonIdx))) {
    body = raw.slice(colonIdx + 1).trim();
  }

  const rawLines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rawParts = rawLines.flatMap((ln) => ln.split(/[,;]+/).map((p) => p.trim()).filter(Boolean));
  const clauses = [];

  const hasExplicitCodeRe = /(?:^|[^A-Za-z0-9])0?\d*\s*[A-Za-z]{2}\d{2}/i;
  const hasShortBtRe = /(?:^|[^A-Za-z0-9])0?\d*\s*BT(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ])/i;
  const hasPatientMarkerRe = /(?:^|\s)(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*[A-Za-zÀ-Ỹa-zà-ỹ]/i;

  let idxPart = 0;
  while (idxPart < rawParts.length) {
    const pC = rawParts[idxPart].replace(/^(?:và|cùng)\s+/i, '').trim();
    if (!pC) {
      idxPart += 1;
      continue;
    }
    const startsWithMeal = /^(?:sáng|trưa|chiều|tối)\b/i.test(pC);
    const hasCode = hasExplicitCodeRe.test(pC) || hasShortBtRe.test(pC);
    const stripCodeFromCurrent = pC
      .replace(/^(?:khoa\s+)?(?:tiêu hóa|tiêu hoá|nội tiết(?:\s*và\s*đtđ)?|nhiệt đới|bệnh nhiệt đới|tim mạch|thần kinh|mắt)\s+/i, '')
      .replace(/[-+]?\s*0?\d*\s*[A-Za-z]{2}\d{2}[A-Za-z]?(?:-\d{2})?/gi, '')
      .replace(/[-+]?\s*0?\d*\s*BT\b/gi, '')
      .trim();
    const currentHasNoPatientName = !stripCodeFromCurrent && !hasPatientMarkerRe.test(pC);

    if (startsWithMeal && !hasCode && clauses.length > 0) {
      clauses[clauses.length - 1] = `${clauses[clauses.length - 1]}, ${pC}`;
    } else if (hasCode && currentHasNoPatientName && idxPart + 1 < rawParts.length) {
      rawParts[idxPart + 1] = `${pC} ${rawParts[idxPart + 1].trim()}`;
    } else {
      clauses.push(pC);
    }
    idxPart += 1;
  }

  let lastKnownBirthYear = '';
  const rows = [];

  for (const cl of clauses) {
    const work = cl
      .replace(/^(?:khoa\s+)?(?:tiêu hóa|tiêu hoá|nội tiết(?:\s*và\s*đtđ)?|nhiệt đới|bệnh nhiệt đới|tim mạch|thần kinh|mắt)\s+/i, '')
      .trim();
    const segDeptHint = inferDepartmentFromText(work, globalDeptHint);

    let birthYear = '';
    const dobMatch = work.match(/(?:\b|ns\s*|sinh\s*)(19\d{2}|20\d{2})(?:\b|\))/i);
    if (dobMatch) {
      birthYear = dobMatch[1];
      lastKnownBirthYear = birthYear;
    } else if (lastKnownBirthYear && !/nb|bn|bệnh nhân/i.test(work)) {
      birthYear = lastKnownBirthYear;
    }

    const bnMatch = work.match(/(?:^|\s)(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*(.+)$/i);
    const prefix = bnMatch ? work.slice(0, bnMatch.index) : work;
    let suffixAfterBn = bnMatch ? bnMatch[1] : '';

    const codePairs = [];
    let lastMatchEnd = 0;
    const fullRe = /(?:0?(\d+)\s*)?([A-Za-z]{2}\d{2})([A-Za-z](?=[\s\d-]|$))?/g;
    let mPair;
    while ((mPair = fullRe.exec(prefix)) !== null) {
      codePairs.push({
        qty: mPair[1] ? Math.max(1, parseInt(mPair[1], 10) || 1) : 1,
        code: `${mPair[2]}${mPair[3] || ''}`.toUpperCase(),
      });
      lastMatchEnd = Math.max(lastMatchEnd, mPair.index + mPair[0].length);
    }

    const shortRe = /(?:0?(\d+)\s*)?(?:^|[^A-Za-z])(BT)(?!\d)(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ]|$)/gi;
    while ((mPair = shortRe.exec(prefix)) !== null) {
      codePairs.push({
        qty: mPair[1] ? Math.max(1, parseInt(mPair[1], 10) || 1) : 1,
        code: 'BT01',
      });
      lastMatchEnd = Math.max(lastMatchEnd, mPair.index + mPair[0].length);
    }

    if (suffixAfterBn) {
      const suffixRe = /[-+]?\s*(?:0?(\d+)\s*)?([A-Za-z]{2}\d{2})([A-Za-z](?=[\s\d-]|$))?/g;
      let mSuf;
      while ((mSuf = suffixRe.exec(suffixAfterBn)) !== null) {
        codePairs.push({
          qty: mSuf[1] ? Math.max(1, parseInt(mSuf[1], 10) || 1) : 1,
          code: `${mSuf[2]}${mSuf[3] || ''}`.toUpperCase(),
        });
      }
      suffixAfterBn = suffixAfterBn
        .replace(/[-+]?\s*(?:0?\d+\s*)?[A-Za-z]{2}\d{2}[A-Za-z]?(?:-\d{2})?/g, '')
        .trim();
    }

    if (codePairs.length === 0) codePairs.push({ qty: 1, code: 'BT01' });

    const rawPatientSegment = bnMatch ? suffixAfterBn : prefix.slice(lastMatchEnd);
    const splitNames = String(rawPatientSegment || '')
      .split(/\s+(?:và|cùng|&)\s+(?=(?:nb|bn|bệnh nhân|người bệnh)\b|[A-ZÀ-Ỹ])/i)
      .map((part) => cleanNutritionPatientName(part))
      .filter(Boolean);
    const patientList = splitNames.length > 0 ? splitNames : [cleanNutritionPatientName(rawPatientSegment)].filter(Boolean);
    if (!patientList.length) continue;

    const targetSessions = inferSessionsFromText(work, defaultSession);

    for (const pair of codePairs) {
      const dietMeta = parseHospitalDietCode(pair.code);
      const perPatientTotalQty =
        patientList.length > 1 && pair.qty >= patientList.length && pair.qty % patientList.length === 0
          ? Math.max(1, Math.floor(pair.qty / patientList.length))
          : pair.qty;

      for (const pName of patientList) {
        const matchedSessionsForPatient = targetSessions
          .map((sessItem) => ({
            sessItem,
            matchResult: findMatchingOrderForPatient(
              dateMeals,
              pName,
              sessItem,
              pair.code,
              segDeptHint,
              birthYear,
              orderDate
            ),
          }))
          .filter((entry) => Boolean(entry.matchResult.order));

        const activeSessionEntries =
          matchedSessionsForPatient.length > 0
            ? matchedSessionsForPatient
            : targetSessions.map((sessItem) => ({
                sessItem,
                matchResult: findMatchingOrderForPatient(
                  dateMeals,
                  pName,
                  sessItem,
                  pair.code,
                  segDeptHint,
                  birthYear,
                  orderDate
                ),
              }));

        const perSessionQty =
          activeSessionEntries.length > 1 &&
          perPatientTotalQty >= activeSessionEntries.length &&
          perPatientTotalQty % activeSessionEntries.length === 0
            ? Math.max(1, Math.floor(perPatientTotalQty / activeSessionEntries.length))
            : perPatientTotalQty;

        for (const { sessItem, matchResult } of activeSessionEntries) {
          const matchedOrder = matchResult.order;
          // Chỉ lấy tên từ matchedOrder khi đã tìm được dòng khớp chính xác; sai tên thì giữ nguyên tên người dùng gõ
          const resolvedPatientName = matchedOrder
            ? cleanNutritionPatientName(pName, matchedOrder.patient_name)
            : cleanNutritionPatientName(pName);
          const resolvedBirthYear = birthYear || extractBirthYearFromOrder(matchedOrder);
          const orderedQty = matchedOrder ? Math.max(1, Number(matchedOrder.quantity) || 1) : null;
          const effectiveQty =
            actionType === 'DECREASE' && orderedQty !== null
              ? Math.min(perSessionQty, orderedQty)
              : perSessionQty;

          const resolvedDept = matchedOrder?.dept || matchHospitalDepartment(segDeptHint, filterDept);
          const resolvedSessionCode = sessItem || matchedOrder?.meal_session || defaultSession;
          const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === resolvedSessionCode);
          const resolvedDietCode = pair.code || dietMeta.fullCode || matchedOrder?.hospital_diet_code || 'BT01';
          const signedQty = actionType === 'DECREASE' ? -effectiveQty : effectiveQty;
          const statusNote = matchedOrder ? 'Ok' : 'Lỗi không có danh sách';

          rows.push({
            adjustment_date: orderDate,
            department_name: resolvedDept,
            meal_type: `${sessionObj?.label || resolvedSessionCode} [${resolvedDietCode}]`,
            quantity: signedQty,
            reason: `[${actionType === 'DECREASE' ? 'HỦY' : 'BỔ SUNG'}] BN: ${resolvedPatientName}${resolvedBirthYear ? ` (NS: ${resolvedBirthYear})` : ''} · Mã: ${resolvedDietCode} · SL: ${signedQty > 0 ? `+${signedQty}` : signedQty} · Ghi chú: ${statusNote} · Gốc: ${work}`,
            _meta: {
              dept: resolvedDept,
              actionType,
              dietCode: resolvedDietCode,
              sessionCode: resolvedSessionCode,
              sessionLabel: sessionObj?.label || resolvedSessionCode,
              patientName: resolvedPatientName,
              birthYear: resolvedBirthYear,
              qty: effectiveQty,
              signedQty,
              orderDate,
              matchedOrderId: matchedOrder?.id || null,
              matchedOrderCurrentQty: matchedOrder ? Number(matchedOrder.quantity) || 0 : null,
              matchedOrderNotes: matchedOrder?.notes || '',
              matchCount: matchResult.matchCount,
              totalPatientRows: matchResult.totalPatientRows,
              statusNote,
            },
          });
        }
      }
    }
  }

  const perPatientSeen = {};
  for (let idxR = 0; idxR < rows.length; idxR++) {
    const m = rows[idxR]._meta || {};
    const key = normalizeVietnameseName(m.patientName || '');
    if (key && m.totalPatientRows > 0) {
      const seq = (perPatientSeen[key] || 0) + 1;
      perPatientSeen[key] = seq;
      rows[idxR]._meta = { ...m, matchCount: Math.min(seq, m.totalPatientRows) };
    }
  }

  if (rows.length === 0) {
    return { error: 'Chưa bóc tách được dòng nào.' };
  }

  const totalNet = rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0);
  const deptSet = Array.from(new Set(rows.map((r) => r._meta?.dept).filter(Boolean)));
  const sessionSet = Array.from(new Set(rows.map((r) => r._meta?.sessionLabel).filter(Boolean)));
  const detailLines = rows
    .map((r, idx) => {
      const m = r._meta || {};
      return `${idx + 1}. ${m.patientName}${m.birthYear ? ` (${m.birthYear})` : ''} - ${m.dept} - ${m.dietCode} (${m.signedQty > 0 ? `+${m.signedQty}` : m.signedQty} suất)`;
    })
    .join('\n');

  const telegramText = buildDefaultTelegramSummary({
    modeTitle: 'TIN NHẮN DINH DƯỠNG',
    dept: deptSet.join(', '),
    sessionLabel: sessionSet.join(', '),
    orderDateStr: orderDateFormatted,
    ticketNumber: 'ZALO-DD',
    totalMeals: totalNet,
    detailSummary: '\n' + detailLines,
  });

  return { rows, telegramText };
};