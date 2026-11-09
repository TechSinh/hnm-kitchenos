// Chạy: node generate_template.js
// Nếu thiếu thư viện: npm install xlsx

// SheetJS Community không ghi font đậm; cập nhật styles.xml trong ZIP bằng Node.js.
function boldHeaders(buffer, headerRows) {
  const crc32 = (data) => {
    let crc = 0xffffffff;
    for (const byte of data) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) {
        crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  const end = buffer.subarray(buffer.length - 22);
  if (end.readUInt32LE(0) !== 0x06054b50) throw new Error('ZIP không hợp lệ.');
  const entries = [];
  let cursor = end.readUInt32LE(16);
  for (let i = 0; i < end.readUInt16LE(10); i++) {
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const centralLength = 46 + nameLength
      + buffer.readUInt16LE(cursor + 30) + buffer.readUInt16LE(cursor + 32);
    const central = Buffer.from(buffer.subarray(cursor, cursor + centralLength));
    const name = central.subarray(46, 46 + nameLength).toString('utf8');
    const offset = central.readUInt32LE(42);
    const localLength = 30 + buffer.readUInt16LE(offset + 26)
      + buffer.readUInt16LE(offset + 28);
    if (central.readUInt16LE(10) !== 0) throw new Error('ZIP phải không nén.');
    entries.push({
      name, central,
      local: Buffer.from(buffer.subarray(offset, offset + localLength)),
      data: buffer.subarray(offset + localLength, offset + localLength + central.readUInt32LE(20)),
    });
    cursor += centralLength;
  }
  const styles = entries.find((entry) => entry.name === 'xl/styles.xml');
  if (!styles) throw new Error('Không tìm thấy styles.xml.');
  let fontId;
  let styleId;
  let xml = styles.data.toString('utf8').replace(
    /<fonts count="(\d+)">([\s\S]*?)<\/fonts>/,
    (_, count, contents) => {
      fontId = Number(count);
      return `<fonts count="${fontId + 1}">${contents}<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>`;
    },
  );
  xml = xml.replace(/<cellXfs count="(\d+)">([\s\S]*?)<\/cellXfs>/, (_, count, contents) => {
    styleId = Number(count);
    return `<cellXfs count="${styleId + 1}">${contents}<xf numFmtId="0" fontId="${fontId}" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>`;
  });
  if (fontId === undefined || styleId === undefined) throw new Error('Không thể tạo font đậm.');
  styles.data = Buffer.from(xml, 'utf8');
  headerRows.forEach((rows, index) => {
    const sheet = entries.find((entry) => entry.name === `xl/worksheets/sheet${index + 1}.xml`);
    if (!sheet) throw new Error(`Không tìm thấy sheet ${index + 1}.`);
    sheet.data = Buffer.from(sheet.data.toString('utf8').replace(
      /<row\b[^>]*\br="(\d+)"[^>]*>[\s\S]*?<\/row>/g,
      (row, number) => rows.includes(Number(number))
        ? row.replace(/<c\b([^>]*)>/g, (_, attrs) =>
          `<c${attrs.replace(/\s+s="[^"]*"/g, '')} s="${styleId}">`)
        : row,
    ), 'utf8');
  });
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const entry of entries) {
    const crc = crc32(entry.data);
    for (const [header, crcOffset, sizeOffset] of [
      [entry.local, 14, 18], [entry.central, 16, 20],
    ]) {
      header.writeUInt32LE(crc, crcOffset);
      header.writeUInt32LE(entry.data.length, sizeOffset);
      header.writeUInt32LE(entry.data.length, sizeOffset + 4);
    }
    entry.central.writeUInt32LE(offset, 42);
    locals.push(entry.local, entry.data);
    centrals.push(entry.central);
    offset += entry.local.length + entry.data.length;
  }
  const directory = Buffer.concat(centrals);
  const footer = Buffer.from(end);
  footer.writeUInt32LE(directory.length, 12);
  footer.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, footer]);
}

async function main() {
  let XLSX;
  try {
    const module = await import('xlsx');
    XLSX = module.default || module;
  } catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    throw new Error('Thiếu thư viện xlsx. Hãy chạy: npm install xlsx', { cause: error });
  }
  const { writeFileSync } = await import('node:fs');
  const { dirname, resolve } = await import('node:path');
  const sheets = [
    ['1. Danh Muc & To Chuc', [
      ['Nhân sự & Phân quyền', ['Mã NV', 'Họ Tên', 'Phòng Ban', 'Chức Danh (Mã 32 MTCV)', 'Vai Trò Hệ Thống (Admin/QLC/NV)', 'Tài Khoản Email', 'Trạng Thái']],
      ['Danh mục Nguyên liệu (Master 02)', ['Mã NL', 'Tên Nguyên Liệu', 'Đơn vị tính', 'Quy cách đóng gói', 'Tỷ lệ thu hồi (%)', 'Hao hụt cho phép (%)', 'Hạn mức tồn']],
      ['Nhà Cung Cấp', ['Mã NCC', 'Tên NCC', 'Mã Số Thuế', 'Người Liên Hệ', 'SĐT', 'Nhóm Hàng Cung Cấp']],
    ]],
    ['2. Cong Thuc & Thuc Don', [
      ['Định lượng Món ăn (BOM)', ['Mã Món', 'Tên Món', 'Mã Nguyên Liệu', 'Định Lượng 1 Suất (gram/ml)', 'Ghi Chú']],
      ['Thực đơn Bệnh lý (SABL)', ['Mã Chế độ ăn (BT01, DD01...)', 'Khung Bữa (Sáng, Trưa, Tối)', 'Tên Món', 'Ghi Chú Y tế']],
    ]],
    ['3. Van Hanh Kho & Nhap Xuat', [
      ['Phiếu Nhập Kho', ['Mã Phiếu', 'Ngày Nhập', 'Mã NCC', 'Mã NL', 'Số Lượng Thực Nhận', 'Đơn Giá', 'Số Lô', 'Hạn Sử Dụng', 'Nhiệt Độ Lúc Nhận (C)']],
      ['Phiếu Xuất Kho', ['Mã Phiếu', 'Ngày Xuất', 'Bộ Phận Nhận', 'Mã NL', 'Số Lượng Xuất', 'Lý Do Xuất']],
    ]],
    ['4. Van Hanh Ca & POS', [
      ['Đối soát POS', ['Ngày', 'Ca (Sáng/Chiều)', 'Mã Máy POS (T2/T4/SieuThi)', 'Doanh Thu Hệ Thống', 'Tiền Mặt Thực Đếm', 'Chuyển Khoản', 'Chênh Lệch', 'Ghi Chú']],
    ]],
    ['5. QA & An Toan Thuc Pham', [
      ['Kiểm thực 3 bước', ['Ngày', 'Mã Món', 'Nhiệt độ tâm (C)', 'Đánh giá cảm quan', 'Người kiểm tra']],
      ['Sự cố ATTP & NCR', ['Mã NCR', 'Ngày phát hiện', 'Bộ phận', 'Mô tả sự cố', 'Mức độ (Thấp/Cao/Nghiêm trọng)', 'Trạng thái xử lý']],
    ]],
  ];
  const workbook = XLSX.utils.book_new();
  const headerRows = [];
  for (const [name, tables] of sheets) {
    const rows = [];
    const bold = [];
    const merges = [];
    const widths = [];
    tables.forEach(([title, headers], index) => {
      if (index) rows.push([], []);
      bold.push(rows.length + 1, rows.length + 2);
      merges.push({ s: { r: rows.length, c: 0 }, e: { r: rows.length, c: headers.length - 1 } });
      rows.push([title], headers, headers.map(() => ''));
      headers.forEach((header, column) => {
        widths[column] = Math.max(widths[column] || 22, header.length + 4);
      });
    });
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet['!cols'] = widths.map((wch) => ({ wch }));
    worksheet['!merges'] = merges;
    worksheet['!rows'] = rows.map((_, index) => ({ hpt: bold.includes(index + 1) ? 26 : 20 }));
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
    headerRows.push(bold);
  }
  const output = resolve(dirname(resolve(process.argv[1])), 'HNM_Master_Data_Template.xlsx');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx', compression: false });
  writeFileSync(output, boldHeaders(buffer, headerRows));
  console.log(`Đã tạo: ${output}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
