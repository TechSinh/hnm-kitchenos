import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import QRCode from 'react-qr-code';

export function printThermalLabel(title, lines, scanValue, doc = document) {
  if (typeof scanValue !== 'string' || !scanValue.trim()) {
    throw new Error('Thiếu mã định danh để tạo mã QR.');
  }
  const frame = doc.createElement('iframe');
  frame.title = 'Bản in tem nhiệt';
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-10000px;top:0';
  doc.body.appendChild(frame);
  const printWindow = frame.contentWindow;
  const printDocument = frame.contentDocument;
  if (!printWindow || !printDocument) {
    frame.remove();
    throw new Error('Không tạo được khung in tem.');
  }
  try {
    const style = printDocument.createElement('style');
    style.textContent = '@page { size: 80mm 50mm; margin: 3mm; } body { margin: 0; font: 8pt sans-serif; } h1 { font-size: 11pt; margin: 0 0 1mm; } p { margin: .5mm 0; overflow-wrap: anywhere; } .label { display: flex; gap: 2mm; } .details { flex: 1; min-width: 0; } .qr { width: 22mm; height: 22mm; padding: 2mm; background: white; box-sizing: content-box; flex: none; } .qr svg { display: block; width: 100%; height: 100%; }';
    printDocument.head.appendChild(style);
    const heading = printDocument.createElement('h1');
    heading.textContent = title;
    printDocument.body.appendChild(heading);
    const layout = printDocument.createElement('div');
    layout.className = 'label';
    const details = printDocument.createElement('div');
    details.className = 'details';
    for (const [label, value] of lines) {
      const line = printDocument.createElement('p');
      line.textContent = `${label}: ${value ?? ''}`;
      details.appendChild(line);
    }
    const qr = printDocument.createElement('div');
    qr.className = 'qr';
    const svg = renderToStaticMarkup(React.createElement(QRCode, { value: scanValue, level: 'M' }));
    const parsed = new printWindow.DOMParser().parseFromString(svg, 'image/svg+xml');
    if (parsed.documentElement.localName !== 'svg') throw new Error('Không tạo được mã QR.');
    qr.appendChild(printDocument.importNode(parsed.documentElement, true));
    layout.appendChild(details);
    layout.appendChild(qr);
    printDocument.body.appendChild(layout);
    printWindow.onafterprint = () => frame.remove();
    printWindow.focus();
    printWindow.print();
  } catch (error) {
    frame.remove();
    throw error;
  }
}
