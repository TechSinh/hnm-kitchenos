import { HOSPITAL_DEPARTMENTS, CLINICAL_MEAL_SESSIONS, parseHospitalDietCode } from './hospitalDietCatalog.mjs';

const DEPARTMENT_ORDER = HOSPITAL_DEPARTMENTS.map((d) => d.name);

const PATIENT_TAIL_STOP_PATTERN =
  /\b(học|do|vì|bởi|ra viện|xuất viện|nhập viện|chuyển khoa|chuyển viện|mổ|phẫu thuật|nhịn|cắt ăn|báo hủy|hủy|bổ sung|thêm|đổi|sang|thành|từ|ngày|bữa|sáng|trưa|chiều|tối|phụ|khoa|giường|buồng)\b/i;

const DEPT_PREFIX_PATTERN =
  /^(?:khoa\s+)?(?:hstc|hscc|hồi sức(?:\s*tích cực)?|cấp cứu|chống độc|tiêu hóa|tiêu hoá|nội tiết(?:\s*và\s*đtđ)?|nhiệt đới|bệnh nhiệt đới|tim mạch|thần kinh|mắt|rhm)\s*[:.-]?\s*/i;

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

const HIS_SESSION_HOURS = [
  { hour: 6, sessionCode: 'SESSION_01' },
  { hour: 9, sessionCode: 'SESSION_02' },
  { hour: 11, sessionCode: 'SESSION_03' },
  { hour: 15, sessionCode: 'SESSION_04' },
  { hour: 17, sessionCode: 'SESSION_05' },
  { hour: 21, sessionCode: 'SESSION_06' },
];

const hourToSessionCode = (hRaw) => {
  const h = parseInt(hRaw, 10);
  if (Number.isNaN(h) || h < 0 || h > 23) return null;

  // Khớp trực tiếp 6 khung giờ chuẩn HIS: 6h, 9h, 11h, 15h, 17h, 21h
  const exact = HIS_SESSION_HOURS.find((item) => item.hour === h);
  if (exact) return exact.sessionCode;

  // Quy đổi các giờ HIS lệch chuẩn (VD: 12h -> khung 11h SESSION_03, 18h -> khung 17h SESSION_05) về mốc gần nhất
  let nearest = HIS_SESSION_HOURS[0];
  let minDiff = Math.abs(h - nearest.hour);
  for (let i = 1; i < HIS_SESSION_HOURS.length; i += 1) {
    const diff = Math.abs(h - HIS_SESSION_HOURS[i].hour);
    if (diff < minDiff) {
      minDiff = diff;
      nearest = HIS_SESSION_HOURS[i];
    }
  }
  return nearest.sessionCode;
};

export const inferSessionsFromText = (str, fallback = 'SESSION_05') => {
  const low = stripDiacritics(str).toLowerCase();
  const hits = [];
  const pushHit = (code, index) => {
    if (!code) return;
    if (!hits.some((h) => h.code === code)) {
      hits.push({ code, index });
    }
  };

  if (/\bca\s*ngay\b|\btat\s*ca\s*cac\s*bua\b|\btoan\s*bo\b/i.test(low)) {
    return CLINICAL_MEAL_SESSIONS.map((s) => s.sessionCode);
  }

  // Bắt chuỗi mốc giờ liệt kê như "12,15,18,21h" hoặc từng mốc giờ riêng lẻ "15h", "17h", "21h"
  const multiHourRe = /\b(\d{1,2}(?:\s*(?:,|\/|-|và)\s*\d{1,2})+)\s*(?:h|giờ|gio)\b/gi;
  let mhr;
  while ((mhr = multiHourRe.exec(low)) !== null) {
    const nums = mhr[1].match(/\d{1,2}/g) || [];
    for (const n of nums) {
      const sc = hourToSessionCode(n);
      if (sc) pushHit(sc, mhr.index);
    }
  }

  // Bắt tất cả mốc giờ cụ thể trong câu (VD: 15h, 17h, 21h hoặc 6h, 11h30...)
  const hourRe = /\b(\d{1,2})\s*(?:h|giờ|gio)(?:\d{1,2})?\b/gi;
  let hm;
  while ((hm = hourRe.exec(low)) !== null) {
    const sc = hourToSessionCode(hm[1]);
    if (sc) pushHit(sc, hm.index);
  }

  // Bắt các từ khóa bữa trong câu (sáng, phụ sáng, trưa, phụ chiều, chiều, tối, phụ tối)
  const wordMatchers = [
    { code: 'SESSION_02', re: /\bphu\s*sang\b/gi },
    { code: 'SESSION_04', re: /\bphu\s*chieu\b/gi },
    { code: 'SESSION_06', re: /\bphu\s*toi\b/gi },
    { code: 'SESSION_01', re: /(?<!phu\s)\bsang\b/gi },
    { code: 'SESSION_03', re: /\btrua\b/gi },
    { code: 'SESSION_05', re: /(?<!phu\s)\b(?:chieu|toi)\b/gi },
  ];
  for (const wm of wordMatchers) {
    let m;
    while ((m = wm.re.exec(low)) !== null) {
      pushHit(wm.code, m.index);
    }
  }

  if (hits.length > 0) {
    hits.sort((a, b) => a.index - b.index);
    return hits.map((h) => h.code);
  }
  return [fallback];
};

export const inferDepartmentFromText = (str, fallback = '') => {
  const raw = String(str || '').trim();
  if (!raw) return fallback;
  const lower = raw.toLowerCase();

  const rules = [
    [/\bhstc\b|\bhscc\b|hồi sức|chống độc|cấp cứu/i, /hồi sức|chống độc/i],
    [/nội tiết/i, /nội tiết/i],
    [/tim mạch/i, /tim mạch/i],
    [/thần kinh/i, /thần kinh/i],
    [/\bmắt\b|\brhm\b/i, /mắt/i],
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
    .replace(/\b\d{1,2}\s*(?:h|giờ|gio)(?:\d{1,2})?\b/gi, ' ')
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

  const cleaned = s.replace(/\s+/g, ' ').trim();
  // Tên bệnh nhân tiếng Việt hợp lệ phải có ít nhất 2 ký tự chữ cái (tránh rác 1 chữ cái như "H")
  const letterCount = (cleaned.match(/[A-Za-zÀ-Ỹà-ỹ]/g) || []).length;
  if (letterCount < 2) return '';

  return cleaned.toUpperCase();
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

  const exactNameRows = (dateMeals || []).filter((m) => {
    if (m.isAggregated) return false;
    if (targetOrderDate && m.order_date && m.order_date !== targetOrderDate) return false;
    return normalizeVietnameseName(m.patient_name) === normTarget;
  });

  if (!exactNameRows.length) return { order: null, matchCount: 0, totalPatientRows: 0 };

  const rawDietPrefix = String(dietPrefix || '').toUpperCase().replace(/-.*/, '').trim();
  const normalizedDietPrefix = rawDietPrefix.replace(/^([A-Z]{2})(\d)$/, '$10$2');
  const matchesDietCode = (codeVal) => {
    if (!rawDietPrefix) return true;
    const upper = String(codeVal || '').toUpperCase();
    return upper.startsWith(rawDietPrefix) || upper.startsWith(normalizedDietPrefix);
  };

  const matchedCandidates = exactNameRows.filter((m) => {
    if (Number(m.quantity || 0) <= 0) return false;
    const sessOk = !sessionCode || m.meal_session === sessionCode;
    const dietOk = matchesDietCode(m.hospital_diet_code || m.diet_code || '');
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
      if (matchesDietCode(m.hospital_diet_code || '')) s += 20;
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
  if (colonIdx !== -1 && (DEPT_PREFIX_PATTERN.test(raw.slice(0, colonIdx + 1)) || /khoa|hủy|bổ sung|bữa/i.test(raw.slice(0, colonIdx)))) {
    body = raw.slice(colonIdx + 1).trim();
  }

  const rawLines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rawParts = rawLines.flatMap((ln) =>
  ln
    .replace(/\b(\d{1,2}(?:\s*,\s*\d{1,2})+)(\s*(?:h|gi\u1edd|gio))\b/gi, (_, list, unit) =>
      list.replace(/\s*,\s*/g, '__HOUR_COMMA__') + unit
    )
    .split(/[,;]+/)
    .map((p) => p.replace(/__HOUR_COMMA__/g, ',').trim())
    .filter(Boolean)
);
  const clauses = [];

  const hasExplicitCodeRe = /(?:^|[^A-Za-z0-9])[-+]?\s*0?\d*\s*[A-Za-z]{2}\d{1,2}/i;
  const hasShortBtRe = /(?:^|[^A-Za-z0-9])[-+]?\s*0?\d*\s*BT(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ])/i;
  const hasPatientMarkerRe = /(?:^|\s)(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*[A-Za-zÀ-Ỹa-zà-ỹ]/i;

  const stripNonNameTokens = (str) =>
    String(str || '')
      .replace(DEPT_PREFIX_PATTERN, '')
      .replace(/[-+]?\s*0?\d*\s*[A-Za-z]{2}\d{1,2}[A-Za-z]?(?:-\d{2})?/gi, ' ')
      .replace(/[-+]?\s*0?\d*\s*BT\b/gi, ' ')
      .replace(/\b\d+\s*bữa\b/gi, ' ')
      .replace(/\b\d{1,2}\s*(?:h|giờ|gio)(?:\d{1,2})?\b/gi, ' ')
      .replace(/\b(?:sáng|trưa|chiều|tối|phụ)\b/gi, ' ')
      .replace(/\bcủa\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  let idxPart = 0;
  while (idxPart < rawParts.length) {
    const pC = rawParts[idxPart].replace(/^(?:và|cùng)\s+/i, '').trim();
    if (!pC) {
      idxPart += 1;
      continue;
    }
    const startsWithMealOrHour = /^(?:sáng|trưa|chiều|tối|phụ|\d{1,2}\s*(?:h|giờ|gio))\b/i.test(pC);
    const hasCode = hasExplicitCodeRe.test(pC) || hasShortBtRe.test(pC);
    const remainingNameText = stripNonNameTokens(pC);
    const currentHasNoPatientName = !remainingNameText && !hasPatientMarkerRe.test(pC);

    if (startsWithMealOrHour && !hasCode && clauses.length > 0) {
      // Nối các mốc giờ/bữa bị tách bởi dấu phẩy (VD: "17h", "21h của BN Trần Văn Vận") vào mệnh đề trước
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
    const segDeptHint = inferDepartmentFromText(cl, globalDeptHint);
    const work = cl.replace(DEPT_PREFIX_PATTERN, '').trim();

    let birthYear = '';
    const dobMatch = work.match(/(?:\b|ns\s*|sinh\s*)(19\d{2}|20\d{2})(?:\b|\))/i);
    if (dobMatch) {
      birthYear = dobMatch[1];
      lastKnownBirthYear = birthYear;
    } else if (lastKnownBirthYear && !/nb|bn|bệnh nhân/i.test(work)) {
      birthYear = lastKnownBirthYear;
    }

    const bnMatch = work.match(/(?:^|\s)(?:của\s+)?(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*(.+)$/i);
    const prefix = bnMatch ? work.slice(0, bnMatch.index) : work;
    let suffixAfterBn = bnMatch ? bnMatch[1] : '';

    const mealCountMatch = work.match(/(?:\bx\s*)?(\d+)\s*bữa\b/i);
    const explicitMealCount = mealCountMatch ? Math.max(1, parseInt(mealCountMatch[1], 10) || 1) : 1;

    const codePairs = [];
    let lastMatchEnd = 0;
    const fullRe = /(?:^|[^A-Za-z0-9])[-+]?\s*0?(\d+)?\s*([A-Za-z]{2}\d{1,2})([A-Za-z](?=[\s\d-]|$))?/gi;
    let mPair;
    while ((mPair = fullRe.exec(prefix)) !== null) {
      const baseUnitQty = mPair[1] ? Math.max(1, parseInt(mPair[1], 10) || 1) : 1;
      codePairs.push({
        qty: baseUnitQty,
        unitQty: baseUnitQty,
        mealCount: explicitMealCount,
        code: `${mPair[2]}${mPair[3] || ''}`.toUpperCase(),
      });
      lastMatchEnd = Math.max(lastMatchEnd, mPair.index + mPair[0].length);
    }

    const shortRe = /(?:0?(\d+)\s*)?(?:^|[^A-Za-z])(BT)(?!\d)(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ]|$)/gi;
    while ((mPair = shortRe.exec(prefix)) !== null) {
      const baseUnitQty = mPair[1] ? Math.max(1, parseInt(mPair[1], 10) || 1) : 1;
      codePairs.push({
        qty: baseUnitQty,
        unitQty: baseUnitQty,
        mealCount: explicitMealCount,
        code: 'BT01',
      });
      lastMatchEnd = Math.max(lastMatchEnd, mPair.index + mPair[0].length);
    }

    if (suffixAfterBn) {
      const suffixRe = /(?:^|[^A-Za-z0-9])[-+]?\s*0?(\d+)?\s*([A-Za-z]{2}\d{1,2})([A-Za-z](?=[\s\d-]|$))?/gi;
      let mSuf;
      while ((mSuf = suffixRe.exec(suffixAfterBn)) !== null) {
        const baseUnitQty = mSuf[1] ? Math.max(1, parseInt(mSuf[1], 10) || 1) : 1;
        codePairs.push({
          qty: baseUnitQty,
          unitQty: baseUnitQty,
          mealCount: explicitMealCount,
          code: `${mSuf[2]}${mSuf[3] || ''}`.toUpperCase(),
        });
      }
      suffixAfterBn = suffixAfterBn
        .replace(/[-+]?\s*(?:0?\d+\s*)?[A-Za-z]{2}\d{1,2}[A-Za-z]?(?:-\d{2})?/gi, '')
        .trim();
    }

    if (codePairs.length === 0) {
      codePairs.push({
        qty: explicitMealCount,
        unitQty: 1,
        mealCount: explicitMealCount,
        code: 'BT01',
      });
    }

    const rawPatientSegment = bnMatch
      ? suffixAfterBn
      : prefix.slice(lastMatchEnd).replace(/\b(?:các\s+)?bữa\b.*$/i, '');
    const splitNames = String(rawPatientSegment || '')
      .split(/\s+(?:và|cùng|&)\s+(?=(?:nb|bn|bệnh nhân|người bệnh)\b|[A-ZÀ-Ỹa-zà-ỹ])/i)
      .map((part) => cleanNutritionPatientName(part))
      .filter((name) => name && name !== 'CÁC');
    const patientList = splitNames.length > 0 ? splitNames : [];
    if (!patientList.length) continue;

    const hasExplicitSession = inferSessionsFromText(work, '').length > 0;
    const baseTargetSessions = hasExplicitSession
      ? inferSessionsFromText(work, defaultSession)
      : [defaultSession];

    for (const pair of codePairs) {
      const dietMeta = parseHospitalDietCode(pair.code);
      const perPatientTotalQty =
        patientList.length > 1 && pair.qty >= patientList.length && pair.qty % patientList.length === 0
          ? Math.max(1, Math.floor(pair.qty / patientList.length))
          : pair.qty;

      const defaultMultiMealOrder = ['SESSION_01', 'SESSION_03', 'SESSION_05', 'SESSION_02', 'SESSION_04', 'SESSION_06'];

      for (const pName of patientList) {
        const normPName = normalizeVietnameseName(pName);
        const rawDietPrefix = String(pair.code || '').toUpperCase().replace(/-.*/, '').trim();
        const normalizedDietPrefix = rawDietPrefix.replace(/^([A-Z]{2})(\d)$/, '$10$2');
        const patientOrderSessions =
          explicitMealCount > 1
            ? Array.from(
                new Set(
                  (dateMeals || [])
                    .filter((m) => {
                      if (m.isAggregated) return false;
                      if (orderDate && m.order_date && m.order_date !== orderDate) return false;
                      if (Number(m.quantity || 0) <= 0) return false;
                      if (normalizeVietnameseName(m.patient_name) !== normPName) return false;
                      if (!rawDietPrefix) return true;
                      const orderCode = String(m.hospital_diet_code || m.diet_code || '').toUpperCase();
                      return orderCode.startsWith(rawDietPrefix) || orderCode.startsWith(normalizedDietPrefix);
                    })
                    .map((m) => m.meal_session)
                    .filter(Boolean)
                )
              ).slice(0, explicitMealCount)
            : [];

        const fallbackMultiSessions =
          explicitMealCount > 1
            ? Array.from(
                new Set([
                  ...baseTargetSessions,
                  ...defaultMultiMealOrder.filter((s) => !baseTargetSessions.includes(s)),
                ])
              ).slice(0, explicitMealCount)
            : baseTargetSessions;

        const candidateSessions =
          patientOrderSessions.length > 0 ? patientOrderSessions : fallbackMultiSessions;
        const matchedSessionsForPatient = candidateSessions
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
            : candidateSessions.map((sessItem) => ({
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

        const perSessionQty = perPatientTotalQty;

        for (const { sessItem, matchResult } of activeSessionEntries) {
          const matchedOrder = matchResult.order;
          const resolvedPatientName = matchedOrder
            ? cleanNutritionPatientName(pName, matchedOrder.patient_name)
            : cleanNutritionPatientName(pName);
          if (!resolvedPatientName) continue;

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
              matchedOrderCurrentQty: matchedOrder ? Number(matchedOrder.quantity) || 0 : 0,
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