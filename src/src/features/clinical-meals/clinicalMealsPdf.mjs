import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  resolveDepartmentName,
  parseHospitalDietCode,
  normalizeMealSession,
} from './hospitalDietCatalog.mjs';

let cachedPdfjs = null;

async function getPdfjs() {
  if (cachedPdfjs) return cachedPdfjs;
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  cachedPdfjs = pdfjs;
  return pdfjs;
}

async function extractTextFromArrayBuffer(arrayBuffer) {
  const pdfjsLib = await getPdfjs();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    fullText += textContent.items.map((item) => item.str).join(' ') + '\n';
  }
  return fullText;
}

export async function extractTextFromPDF(file) {
  const arrayBuffer = await file.arrayBuffer();
  return extractTextFromArrayBuffer(arrayBuffer);
}

/**
 * Bóc tách nội dung 1 phiếu báo ăn PDF chuẩn Bạch Mai CS2
 * Hỗ trợ cả dòng theo ngày sinh (dd/mm/yyyy) lẫn mẫu phiếu ghi tuổi (XX tuổi),
 * đồng thời giữ nguyên từng dòng riêng biệt (kể cả cùng 1 BN có 2 suất trùng mã/bữa)
 */
export function parseSingleClinicalPdfText(rawText, filePathHint = '') {
  const cleanText = String(rawText ?? '').replace(/\s+/g, ' ').trim();
  if (!cleanText) return [];

  const ticketMatch = /Số phiếu:\s*(\d+)/i.exec(cleanText);
  const ticketNumber = ticketMatch ? ticketMatch[1] : `PDF-${Date.now().toString().slice(-6)}`;

  const dateMatch = /Ngày ăn:\s*(\d{2})\/(\d{2})\/(\d{4})/i.exec(cleanText);
  const orderDate = dateMatch
    ? `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`
    : new Date().toISOString().split('T')[0];

  const deptMatch = /BỆNH VIỆN BẠCH MAI CƠ SỞ NINH BÌNH\s+(.*?)\s+PHIẾU BÁO ĂN/i.exec(cleanText);
  const department = resolveDepartmentName(deptMatch ? deptMatch[1] : filePathHint);

  const folderHourMatch =
    /(?:Bữa|Khung|Giờ)\s*(\d{1,2})\s*(?:h|giờ)?/i.exec(filePathHint) ||
    /\b(6|9|11|15|17|21)\s*h\b/i.exec(filePathHint);
  const titleSessionMatch = /PHIẾU BÁO ĂN\s+([A-ZÀ-Ỹ0-9]+)\s+Ngày ăn/i.exec(cleanText);
  const mealWordMatch = /PHIẾU BÁO ĂN\s+(SÁNG|TRƯA|CHIỀU|TỐI)\b/i.exec(cleanText);
  const rawSessionHint = folderHourMatch
    ? `${folderHourMatch[1]}h`
    : mealWordMatch
      ? mealWordMatch[1]
      : titleSessionMatch
        ? titleSessionMatch[1]
        : '11h';
  const defaultSession = normalizeMealSession(rawSessionHint);
  const hasExplicitSourceSession = Boolean(folderHourMatch || mealWordMatch);

  const detailSection = cleanText.split(/Tổng suất:|Tổng hợp suất ăn/i)[0] || cleanText;

  // Mẫu 1: có ngày sinh dd/mm/yyyy
  const dobRowRegex =
    /(\d{1,3})\s+(\d{8,15})\s+([A-ZÀ-Ỹ\s\.]+?)\s+(\d{2}\/\d{2}\/\d{4})\s+(.*?)\s+((?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)\d{2}[A-Z0-9-]*\s*-.*?)\s+(\d+)\s+(\d{1,3}(?:\.\d{3})+)/g;

  // Mẫu 2: ghi tuổi (VD: "69 tuổi", "40 tuổi")
  const ageRowRegex =
    /(\d{1,3})\s+(\d{8,15})\s+([A-ZÀ-Ỹ\s\.]+?)\s+(\d{1,3})\s*tuổi\s+(.*?)\s+((?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)\d{2}[A-Z0-9-]*\s*-.*?)\s+(\d+)\s+(\d{1,3}(?:\.\d{3})+)/gi;

  const records = [];
  let match;
  let lineIndex = 0;

  while ((match = dobRowRegex.exec(detailSection)) !== null) {
    lineIndex += 1;
    const stt = match[1].trim();
    const pid = match[2].trim();
    const patientName = match[3].trim().replace(/\s+/g, ' ');
    const dobParts = match[4].split('/');
    const dob = dobParts.length === 3 ? `${dobParts[2]}-${dobParts[1]}-${dobParts[0]}` : null;
    const roomBed = match[5].trim().replace(/\s+/g, ' ');
    const dietFullText = match[6].trim().replace(/\s+/g, ' ');
    const qty = Math.max(1, parseInt(match[7], 10) || 1);
    const price = parseInt(match[8].replace(/\./g, ''), 10) || 0;

    const dietMeta = parseHospitalDietCode(dietFullText);
    const sessionCode = hasExplicitSourceSession ? defaultSession : (dietMeta.sessionCode || defaultSession);
    const orderKey = `${orderDate}|${sessionCode}|${department}|${pid}|${dietMeta.fullCode}|${ticketNumber}|${stt || lineIndex}`;

    records.push({
      order_key: orderKey,
      patient_pid: pid,
      patient_name: patientName,
      date_of_birth: dob,
      room_bed: roomBed,
      department,
      hospital_diet_code: dietMeta.fullCode,
      diet_code: `${dietMeta.fullCode} (${dietMeta.groupName})`,
      quantity: qty,
      unit_price: price || dietMeta.unitPrice,
      meal_session: sessionCode,
      order_date: orderDate,
      notes: dietFullText,
      status: 'Pending',
      ticket_number: ticketNumber,
    });
  }

  if (records.length === 0) {
    while ((match = ageRowRegex.exec(detailSection)) !== null) {
      lineIndex += 1;
      const stt = match[1].trim();
      const pid = match[2].trim();
      const patientName = match[3].trim().replace(/\s+/g, ' ');
      const roomBed = match[5].trim().replace(/\s+/g, ' ');
      const dietFullText = match[6].trim().replace(/\s+/g, ' ');
      const qty = Math.max(1, parseInt(match[7], 10) || 1);
      const price = parseInt(match[8].replace(/\./g, ''), 10) || 0;

      const dietMeta = parseHospitalDietCode(dietFullText);
      const sessionCode = hasExplicitSourceSession ? defaultSession : (dietMeta.sessionCode || defaultSession);
      const orderKey = `${orderDate}|${sessionCode}|${department}|${pid}|${dietMeta.fullCode}|${ticketNumber}|${stt || lineIndex}`;

      records.push({
        order_key: orderKey,
        patient_pid: pid,
        patient_name: patientName,
        date_of_birth: null,
        room_bed: roomBed,
        department,
        hospital_diet_code: dietMeta.fullCode,
        diet_code: `${dietMeta.fullCode} (${dietMeta.groupName})`,
        quantity: qty,
        unit_price: price || dietMeta.unitPrice,
        meal_session: sessionCode,
        order_date: orderDate,
        notes: dietFullText,
        status: 'Pending',
        ticket_number: ticketNumber,
      });
    }
  }

  return records;
}

/**
 * Đọc nhiều file PDF cùng lúc hoặc giải nén trực tiếp file .ZIP
 * Trả về cả fileDetails để hiển thị trực quan từng tệp PDF đã bóc tách
 */
export async function parseClinicalPdfOrZipFiles(fileList) {
  const files = Array.from(fileList || []);
  if (files.length === 0) throw new Error('Chưa chọn tệp PDF hoặc ZIP nào.');

  const allRecords = [];
  const fileDetails = [];
  let processedPdfCount = 0;

  for (const file of files) {
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.zip')) {
      let JSZip;
      try {
        JSZip = (await import('jszip')).default;
      } catch {
        throw new Error('Thiếu thư viện giải nén ZIP. Chạy lệnh "npm install jszip" trên Terminal rồi thử lại.');
      }
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const pdfEntries = Object.keys(zip.files)
        .filter((entryName) => !zip.files[entryName].dir && entryName.toLowerCase().endsWith('.pdf'))
        .sort();

      for (const entryName of pdfEntries) {
        const buffer = await zip.files[entryName].async('arraybuffer');
        const text = await extractTextFromArrayBuffer(buffer);
        const records = parseSingleClinicalPdfText(text, entryName);
        const mealsCount = records.reduce((s, r) => s + (Number(r.quantity) || 1), 0);
        allRecords.push(...records);
        fileDetails.push({
          fileName: entryName.split('/').pop() || entryName,
          department: records[0]?.department || '',
          orderDate: records[0]?.order_date || '',
          ticketNumber: records[0]?.ticket_number || '',
          rowCount: records.length,
          totalMeals: mealsCount,
        });
        processedPdfCount++;
      }
    } else if (lowerName.endsWith('.pdf')) {
      const text = await extractTextFromPDF(file);
      const records = parseSingleClinicalPdfText(text, file.name);
      const mealsCount = records.reduce((s, r) => s + (Number(r.quantity) || 1), 0);
      allRecords.push(...records);
      fileDetails.push({
        fileName: file.name,
        department: records[0]?.department || '',
        orderDate: records[0]?.order_date || '',
        ticketNumber: records[0]?.ticket_number || '',
        rowCount: records.length,
        totalMeals: mealsCount,
      });
      processedPdfCount++;
    }
  }

  if (allRecords.length === 0) {
    throw new Error('Không đọc được dòng y lệnh bệnh nhân nào từ các tệp PDF/ZIP đã chọn.');
  }

  return {
    processedPdfCount,
    totalMeals: allRecords.reduce((sum, r) => sum + r.quantity, 0),
    records: allRecords,
    fileDetails,
  };
}
