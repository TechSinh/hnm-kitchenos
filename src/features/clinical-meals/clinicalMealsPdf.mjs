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
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error('Tệp PDF rỗng (0 bytes).');
  }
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
  if (!file || file.size === 0) {
    throw new Error('Tệp PDF rỗng (0 bytes).');
  }
  const arrayBuffer = await file.arrayBuffer();
  return extractTextFromArrayBuffer(arrayBuffer);
}

/**
 * Bóc tách nội dung 1 phiếu báo ăn PDF chuẩn Bạch Mai CS2
 * - Tách từng bản ghi theo mốc <STT> <Mã điều trị> để tránh gãy regex khi dính chữ/số hoặc nhiều trang
 * - Hỗ trợ cả dòng theo ngày sinh (dd/mm/yyyy) lẫn mẫu phiếu ghi tuổi (XX tuổi)
 * - Giữ nguyên từng dòng riêng biệt (kể cả cùng 1 BN có 2 suất trùng mã/bữa)
 * - Trả về cả thông tin đối soát số lượng bóc tách so với "Tổng suất" trên phiếu PDF
 */
export function parseSingleClinicalPdfText(rawText, filePathHint = '', metaCollector = null) {
  const cleanText = String(rawText ?? '').replace(/\s+/g, ' ').trim();
  if (!cleanText) return [];

  const ticketMatch = /Số phiếu:\s*(\d+)/i.exec(cleanText);
  const ticketNumber = ticketMatch ? ticketMatch[1] : `PDF-${Date.now().toString().slice(-6)}`;

  const declaredMatches = Array.from(cleanText.matchAll(/Tổng suất:\s*(\d+)/gi));
  const declaredTotalMeals =
    declaredMatches.length > 0
      ? Math.max(...declaredMatches.map((m) => parseInt(m[1], 10) || 0))
      : null;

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

  // Loại bỏ dòng tiêu đề/chân trang lặp lại giữa các trang PDF
  const noBannerText = cleanText.replace(
    /Thời gian in:\s*\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}:\d{2}\s+Số phiếu:\s*\d+\s+Trang\s*\d+\/\s*\d+/gi,
    ' '
  );

  // Cắt phần bảng tổng hợp cuối phiếu, chỉ giữ phần chi tiết bệnh nhân
  let detailSection = noBannerText.split(/Tổng suất:|Tổng hợp suất ăn/i)[0] || noBannerText;
  detailSection = detailSection.replace(/^.*?Ghi chú\s+/i, ' ');

  // Tìm vị trí bắt đầu từng dòng bệnh nhân: <STT 1..3 chữ số> <Mã điều trị 8..15 chữ số>
  const rowStartRegex = /(?:^|\s)(\d{1,3})\s+(\d{8,15})(?=\S|\s)/g;
  const starts = [];
  let sMatch;
  while ((sMatch = rowStartRegex.exec(detailSection)) !== null) {
    starts.push({
      index: sMatch.index,
      stt: sMatch[1].trim(),
      pid: sMatch[2].trim(),
    });
  }

  const records = [];
  let lineIndex = 0;

  for (let i = 0; i < starts.length; i++) {
    const startObj = starts[i];
    const segEnd = i + 1 < starts.length ? starts[i + 1].index : detailSection.length;
    const seg = detailSection.slice(startObj.index, segEnd).trim();
    if (!seg) continue;

    const dobMatch = /(\d{2}\/\d{2}\/\d{4})/.exec(seg);
    const ageMatch = !dobMatch ? /(\d{1,3})\s*tuổi/i.exec(seg) : null;
    const anchorMatch = dobMatch || ageMatch;
    if (!anchorMatch) continue;

    lineIndex += 1;
    const pidPos = seg.indexOf(startObj.pid);
    const rawName = pidPos !== -1 ? seg.slice(pidPos + startObj.pid.length, anchorMatch.index) : '';
    const patientName = rawName.trim().replace(/\s+/g, ' ');

    let dob = null;
    if (dobMatch) {
      const dobParts = dobMatch[1].split('/');
      dob = dobParts.length === 3 ? `${dobParts[2]}-${dobParts[1]}-${dobParts[0]}` : null;
    }

    const rest = seg.slice(anchorMatch.index + anchorMatch[0].length).trim();

    // Tách <số lượng> và <đơn giá> ở cuối khối bản ghi (hỗ trợ cả trường hợp dính số lượng sát chữ/số như "120-125g1 34.900" hoặc "40-42g2 27.700")
    const qtyPriceMatch = /(?:^|[^\d])(\d{1,2})\s+(\d{1,3}(?:\.\d{3})+)\s*$/.exec(rest);
    const qty = qtyPriceMatch ? Math.max(1, parseInt(qtyPriceMatch[1], 10) || 1) : 1;
    const price = qtyPriceMatch ? parseInt(qtyPriceMatch[2].replace(/\./g, ''), 10) || 0 : 0;

    // Tách phần mô tả suất ăn (bắt đầu từ mã chế độ ăn đến trước <số lượng> <đơn giá>)
    const dietExtractRegex =
      /\b((?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)\d{1,2}[A-Z0-9-]*\s*-.*?)(?=(?:^|[^\d])\d{1,2}\s+\d{1,3}(?:\.\d{3})+\s*$)/i;
    const dietExtractMatch = dietExtractRegex.exec(rest);
    const dietFullText = (dietExtractMatch ? dietExtractMatch[1] : rest).trim().replace(/\s+/g, ' ');

    // Phần trước mô tả suất ăn là Buồng/Giường
    const roomBedRaw = dietExtractMatch ? rest.slice(0, dietExtractMatch.index) : rest;
    const roomBed = roomBedRaw.trim().replace(/\s+/g, ' ');

    const dietMeta = parseHospitalDietCode(dietFullText);
    const sessionCode = hasExplicitSourceSession ? defaultSession : (dietMeta.sessionCode || defaultSession);
    const orderKey = `${orderDate}|${sessionCode}|${department}|${startObj.pid}|${dietMeta.fullCode}|${ticketNumber}|${startObj.stt || lineIndex}`;

    records.push({
      order_key: orderKey,
      patient_pid: startObj.pid,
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

  const parsedTotalMeals = records.reduce((s, r) => s + (Number(r.quantity) || 1), 0);
  if (Array.isArray(metaCollector)) {
    metaCollector.push({
      fileName: filePathHint.split('/').pop() || filePathHint,
      filePath: filePathHint,
      ticketNumber,
      department,
      orderDate,
      declaredTotalMeals,
      parsedTotalMeals,
      rowCount: records.length,
      isShortfall: declaredTotalMeals !== null && parsedTotalMeals < declaredTotalMeals,
      shortfallMeals: declaredTotalMeals !== null ? Math.max(0, declaredTotalMeals - parsedTotalMeals) : 0,
    });
  }

  return records;
}

/**
 * Đọc nhiều file PDF cùng lúc hoặc giải nén trực tiếp file .ZIP
 * Trả về cả fileDetails, auditMeta và skippedFiles (bỏ qua file PDF rỗng/lỗi để không làm gãy cả lô)
 */
export async function parseClinicalPdfOrZipFiles(fileList) {
  const files = Array.from(fileList || []);
  if (files.length === 0) throw new Error('Chưa chọn tệp PDF hoặc ZIP nào.');

  const allRecords = [];
  const fileDetails = [];
  const auditMeta = [];
  const skippedFiles = [];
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
        if (!buffer || buffer.byteLength === 0) {
          skippedFiles.push({
            fileName: entryName,
            reason: 'File PDF rỗng (0 bytes)',
          });
          continue;
        }

        let text = '';
        try {
          text = await extractTextFromArrayBuffer(buffer);
        } catch (pdfErr) {
          skippedFiles.push({
            fileName: entryName,
            reason: pdfErr?.message || 'Không đọc được nội dung PDF',
          });
          continue;
        }

        const entryAudit = [];
        const records = parseSingleClinicalPdfText(text, entryName, entryAudit);
        const mealsCount = records.reduce((s, r) => s + (Number(r.quantity) || 1), 0);
        allRecords.push(...records);
        fileDetails.push({
          fileName: entryName.split('/').pop() || entryName,
          department: records[0]?.department || '',
          orderDate: records[0]?.order_date || '',
          ticketNumber: records[0]?.ticket_number || '',
          rowCount: records.length,
          totalMeals: mealsCount,
          declaredTotalMeals: entryAudit[0]?.declaredTotalMeals ?? null,
          isShortfall: entryAudit[0]?.isShortfall ?? false,
        });
        if (entryAudit[0]) auditMeta.push(entryAudit[0]);
        processedPdfCount++;
      }
    } else if (lowerName.endsWith('.pdf')) {
      if (!file.size || file.size === 0) {
        skippedFiles.push({
          fileName: file.name,
          reason: 'File PDF rỗng (0 bytes)',
        });
        continue;
      }

      let text = '';
      try {
        text = await extractTextFromPDF(file);
      } catch (pdfErr) {
        skippedFiles.push({
          fileName: file.name,
          reason: pdfErr?.message || 'Không đọc được nội dung PDF',
        });
        continue;
      }

      const entryAudit = [];
      const records = parseSingleClinicalPdfText(text, file.name, entryAudit);
      const mealsCount = records.reduce((s, r) => s + (Number(r.quantity) || 1), 0);
      allRecords.push(...records);
      fileDetails.push({
        fileName: file.name,
        department: records[0]?.department || '',
        orderDate: records[0]?.order_date || '',
        ticketNumber: records[0]?.ticket_number || '',
        rowCount: records.length,
        totalMeals: mealsCount,
        declaredTotalMeals: entryAudit[0]?.declaredTotalMeals ?? null,
        isShortfall: entryAudit[0]?.isShortfall ?? false,
      });
      if (entryAudit[0]) auditMeta.push(entryAudit[0]);
      processedPdfCount++;
    }
  }

  if (allRecords.length === 0) {
    const skippedDetail = skippedFiles.length
      ? ` (Bỏ qua ${skippedFiles.length} file lỗi: ${skippedFiles.map((s) => `${s.fileName} [${s.reason}]`).join('; ')})`
      : '';
    throw new Error(`Không đọc được dòng y lệnh bệnh nhân nào từ các tệp PDF/ZIP đã chọn.${skippedDetail}`);
  }

  const shortfallItems = auditMeta.filter((x) => x.isShortfall);

  return {
    processedPdfCount,
    skippedFiles,
    totalMeals: allRecords.reduce((sum, r) => sum + r.quantity, 0),
    records: allRecords,
    fileDetails,
    auditMeta,
    shortfallItems,
  };
}