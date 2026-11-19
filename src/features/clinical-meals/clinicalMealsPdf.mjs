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
 */
export function parseSingleClinicalPdfText(rawText, filePathHint = '') {
  const cleanText = String(rawText ?? '').replace(/\s+/g, ' ').trim();
  if (!cleanText) return [];

  // 1. Lấy Số phiếu (VD: Số phiếu: 478066)
  const ticketMatch = /Số phiếu:\s*(\d+)/i.exec(cleanText);
  const ticketNumber = ticketMatch ? ticketMatch[1] : `PDF-${Date.now().toString().slice(-6)}`;

  // 2. Lấy Ngày ăn (VD: Ngày ăn: 19/11/2026)
  const dateMatch = /Ngày ăn:\s*(\d{2})\/(\d{2})\/(\d{4})/i.exec(cleanText);
  const orderDate = dateMatch
    ? `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`
    : new Date().toISOString().split('T')[0];

  // 3. Lấy Tên Khoa từ tiêu đề phiếu
  const deptMatch = /BỆNH VIỆN BẠCH MAI CƠ SỞ NINH BÌNH\s+(.*?)\s+PHIẾU BÁO ĂN/i.exec(cleanText);
  const department = resolveDepartmentName(deptMatch ? deptMatch[1] : filePathHint);

  // 4. Lấy Khung giờ từ tiêu đề phiếu hoặc tên thư mục (VD: "PHIẾU BÁO ĂN 15H", "Bữa 6h")
  const titleSessionMatch = /PHIẾU BÁO ĂN\s+([A-ZÀ-Ỹ0-9]+)\s+Ngày ăn/i.exec(cleanText);
  const folderHourMatch = /Bữa\s*(\d{1,2}h)/i.exec(filePathHint);
  const defaultSession = normalizeMealSession(
    folderHourMatch ? folderHourMatch[1] : titleSessionMatch ? titleSessionMatch[1] : '11h'
  );

  // 5. Cắt phần bảng chi tiết bệnh nhân (trước mục "Tổng suất:" hoặc "Tổng hợp suất ăn")
  const detailSection = cleanText.split(/Tổng suất:|Tổng hợp suất ăn/i)[0] || cleanText;

  // Khớp cả trường hợp Buồng/Giường có [...] lẫn không có [...] (VD: BB 4E-12 (TK), BB 4C-24 - K8)
  const rowRegex =
    /(\d{1,3})\s+(\d{8,15})\s+([A-ZÀ-Ỹ\s\.]+?)\s+(\d{2}\/\d{2}\/\d{4})\s+(.*?)\s+((?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)\d{2}[A-Z0-9-]*\s*-.*?)\s+(\d+)\s+(\d{1,3}(?:\.\d{3})+)/g;

  const records = [];
  let match;
  let lineIndex = 0;

  while ((match = rowRegex.exec(detailSection)) !== null) {
    lineIndex += 1;
    const stt = match[1].trim();
    const pid = match[2].trim();
    const patientName = match[3].trim();
    const dobParts = match[4].split('/');
    const dob = dobParts.length === 3 ? `${dobParts[2]}-${dobParts[1]}-${dobParts[0]}` : null;
    const roomBed = match[5].trim();
    const dietFullText = match[6].trim();
    const qty = Math.max(1, parseInt(match[7], 10) || 1);
    const price = parseInt(match[8].replace(/\./g, ''), 10) || 0;

    const dietMeta = parseHospitalDietCode(dietFullText);
    const sessionCode = dietMeta.sessionCode || defaultSession;

    // Khóa định danh chi tiết theo từng dòng/chế độ ăn để không ghi đè khi 1 bệnh nhân có 2 suất/2 chế độ ăn cùng phiếu
    const orderKey = `${orderDate}|${sessionCode}|${department}|${pid}|${dietMeta.fullCode}|${stt || lineIndex}`;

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

  return records;
}

/**
 * Đọc nhiều file PDF hoặc giải nén trực tiếp file .ZIP (VD: Ngày 19.11.2026.zip gồm 58 file PDF)
 */
export async function parseClinicalPdfOrZipFiles(fileList) {
  const files = Array.from(fileList || []);
  if (files.length === 0) throw new Error('Chưa chọn tệp PDF hoặc ZIP nào.');

  const allRecords = [];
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
        allRecords.push(...records);
        processedPdfCount++;
      }
    } else if (lowerName.endsWith('.pdf')) {
      const text = await extractTextFromPDF(file);
      const records = parseSingleClinicalPdfText(text, file.name);
      allRecords.push(...records);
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
  };
}