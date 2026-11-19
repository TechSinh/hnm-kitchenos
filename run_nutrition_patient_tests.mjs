// Chạy bài test chuyên sâu logic bóc tách tin nhắn Dinh Dưỡng & Bệnh nhân bằng Node.js
// Lệnh chạy: node run_nutrition_patient_tests.mjs

function foldPlain(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function getMealSessions(text, defaultMeal = 'SESSION_05') {
  const low = foldPlain(text).toLowerCase();
  const parts = low.split(/[^a-z]+/);
  const sessions = [];
  if (parts.includes('sang')) sessions.push('SESSION_01');
  if (parts.includes('trua')) sessions.push('SESSION_03');
  if (parts.includes('chieu')) sessions.push('SESSION_05');
  if (parts.includes('toi')) sessions.push('SESSION_06');
  return sessions.length > 0 ? sessions : [defaultMeal];
}

function cleanPatientName(rawName) {
  let s = String(rawName || '')
    .replace(/\(\s*\d+\s*suất\s*\)/gi, '')
    .replace(/\b\d+\s*bữa\b.*$/i, '')
    .replace(/\bbữa\b.*$/i, '')
    .replace(/^(?:của\s*)?(?:bn|bệnh nhân|người bệnh)\s*[:.-]?\s*/i, '')
    .replace(/^(?:và|cùng)\s+/i, '')
    .replace(/^(?:0?\d+\s*)+/, '')
    .replace(/^\d+/, '')
    .trim();
  return s.replace(/\s+/g, ' ').trim().toUpperCase();
}

function parseNutritionText(rawText) {
  const raw = String(rawText || '').trim();
  const sign = /bổ sung|thêm|\+/i.test(raw) ? 1 : -1;

  let body = raw;
  const colonIdx = raw.indexOf(':');
  if (colonIdx !== -1) {
    const head = raw.slice(0, colonIdx);
    if (/khoa|hủy|bổ sung|bữa/i.test(head)) {
      body = raw.slice(colonIdx + 1).trim();
    }
  }

  const hasExplicitCodeRe = /(?:^|[^A-Za-z0-9])0?\d*\s*[A-Za-z]{2}\d{2}/i;
  const hasShortBtRe = /(?:^|[^A-Za-z0-9])0?\d*\s*BT(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ])/i;

  const rawParts = body.split(/[,;]+/).map((p) => p.trim()).filter(Boolean);
  const clauses = [];
  for (const p of rawParts) {
    const pC = p.replace(/^(?:và|cùng)\s+/i, '').trim();
    const startsWithMeal = /^(?:sáng|trưa|chiều|tối)\b/i.test(pC);
    const hasCode = hasExplicitCodeRe.test(pC) || hasShortBtRe.test(pC);
    if (startsWithMeal && !hasCode && clauses.length > 0) {
      clauses[clauses.length - 1] = `${clauses[clauses.length - 1]}, ${pC}`;
    } else if (pC) {
      clauses.push(pC);
    }
  }

  const results = [];
  for (const cl of clauses) {
    const work = cl
      .replace(/^(?:khoa\s+)?(?:nội tiết(?:\s*và\s*đtđ)?|nhiệt đới|bệnh nhiệt đới|tim mạch|thần kinh|mắt)\s+/i, '')
      .trim();

    const bnMatch = work.match(/(?:^|\s)(?:bn|bệnh nhân|người bệnh)\s*[:.-]?\s*(.+)$/i);
    const prefix = bnMatch ? work.slice(0, bnMatch.index) : work;

    const codes = [];
    let lastEnd = 0;

    const fullRe = /(?:0?(\d+)\s*)?([A-Za-z]{2}\d{2})([A-Za-z](?![A-Za-zÀ-Ỹà-ỹ]))?/g;
    let m;
    while ((m = fullRe.exec(prefix)) !== null) {
      const q = m[1] ? Math.max(1, parseInt(m[1], 10) || 1) : 1;
      const c = `${m[2]}${m[3] || ''}`.toUpperCase();
      codes.push({ qty: q, code: c });
      lastEnd = Math.max(lastEnd, m.index + m[0].length);
    }

    const shortRe = /(?:0?(\d+)\s*)?(?:^|[^A-Za-z])(BT)(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ])/gi;
    while ((m = shortRe.exec(prefix)) !== null) {
      const q = m[1] ? Math.max(1, parseInt(m[1], 10) || 1) : 1;
      const c = `${m[2].toUpperCase()}01`;
      codes.push({ qty: q, code: c });
      lastEnd = Math.max(lastEnd, m.index + m[0].length);
    }

    if (codes.length === 0) {
      codes.push({ qty: 1, code: 'BT01' });
    }

    const rawName = bnMatch ? bnMatch[1] : prefix.slice(lastEnd);
    const pname = cleanPatientName(rawName);
    if (!pname) continue;

    const meals = getMealSessions(work, 'SESSION_05');
    for (const c of codes) {
      for (const meal of meals) {
        results.push({
          patientName: pname,
          dietCode: c.code,
          session: meal,
          signedQty: sign * c.qty,
        });
      }
    }
  }

  return results;
}

const cases = [
  [
    'TC1 - 3 bữa sáng, trưa, chiều của BN Trần Văn Vận',
    'Nội tiết -1HP01A 3 bữa sáng, trưa, chiều của BN Trần Văn Vận',
    3,
  ],
  [
    'TC2 - 2 bữa trưa, chiều của BN Trần Long',
    'Nhiệt đới 1HP01A bữa trưa, chiều của BN Trần Long',
    2,
  ],
  [
    'TC3 - Nhiều BN / 2 suất / viết dính mã',
    'Khoa Nội tiết xin hủy suất ăn bữa 17h: 01 DD01 Trần Thị Nhiên, 01 DD01 và 01BT 01Phạm Văn Cường (2 suất), 01 DD01Hoàng Thị Triệu',
    4,
  ],
];

for (const [title, input, expectedCount] of cases) {
  const out = parseNutritionText(input);
  const ok = out.length === expectedCount;
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${title} | got=${out.length}, expected=${expectedCount}`);
  console.log('  ->', JSON.stringify(out));
}
