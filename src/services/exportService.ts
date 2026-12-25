import { jsPDF } from 'jspdf';
import type { TitleBlockInfo } from '../types/exercise';

function buildExportSvgString(
  svgEl: SVGSVGElement,
  width: number,
  height: number,
  includeTitleBlock: boolean,
  tb?: TitleBlockInfo,
): { svgString: string; totalW: number; totalH: number } {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  // Remove pan/zoom transform on inner <g> so we export full crisp blueprint
  const innerG = clone.querySelector('g[transform]');
  if (innerG) innerG.setAttribute('transform', 'translate(0, 0) scale(1)');

  const pad = 28;
  const tbHeight = includeTitleBlock ? 76 : 0;
  const totalW = width + pad * 2;
  const totalH = height + pad * 2 + tbHeight;

  const wrapper = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  wrapper.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  wrapper.setAttribute('width', String(totalW));
  wrapper.setAttribute('height', String(totalH));
  wrapper.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);

  // Crisp white sheet background + outer frame border
  const bg = `<rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#ffffff"/>
  <rect x="8" y="8" width="${totalW - 16}" height="${totalH - 16}" fill="none" stroke="#0f172a" stroke-width="1.8"/>`;

  const innerContent = `<g transform="translate(${pad}, ${pad})">${clone.innerHTML}</g>`;

  let tbSvg = '';
  if (includeTitleBlock && tb) {
    const y0 = totalH - 8 - tbHeight;
    const x0 = 8;
    const tw = totalW - 16;
    const col1 = x0 + Math.round(tw * 0.28);
    const col2 = x0 + Math.round(tw * 0.78);
    tbSvg = `
    <g font-family="Be Vietnam Pro, Arial, sans-serif" fill="#0f172a" font-size="11">
      <rect x="${x0}" y="${y0}" width="${tw}" height="${tbHeight}" fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="${col1}" y1="${y0}" x2="${col1}" y2="${y0 + tbHeight}" stroke="#0f172a" stroke-width="1.2"/>
      <line x1="${col2}" y1="${y0}" x2="${col2}" y2="${y0 + tbHeight}" stroke="#0f172a" stroke-width="1.2"/>
      <line x1="${x0}" y1="${y0 + 25}" x2="${col1}" y2="${y0 + 25}" stroke="#0f172a" stroke-width="1"/>
      <line x1="${x0}" y1="${y0 + 50}" x2="${col1}" y2="${y0 + 50}" stroke="#0f172a" stroke-width="1"/>
      <line x1="${col2}" y1="${y0 + 38}" x2="${x0 + tw}" y2="${y0 + 38}" stroke="#0f172a" stroke-width="1"/>
      <text x="${x0 + 8}" y="${y0 + 16}">Người vẽ: <tspan font-weight="700">${escapeXml(tb.studentName || 'Sinh viên')}</tspan></text>
      <text x="${x0 + 8}" y="${y0 + 41}">Kiểm tra: ${escapeXml(tb.reviewerName)}</text>
      <text x="${x0 + 8}" y="${y0 + 66}">Lớp: ${escapeXml(tb.className || '---')}   STT: ${escapeXml(tb.studentNumber || '--')}</text>
      <text x="${(col1 + col2) / 2}" y="${y0 + 34}" text-anchor="middle" font-size="16" font-weight="800">${escapeXml(tb.drawingTitle)}</text>
      <text x="${(col1 + col2) / 2}" y="${y0 + 58}" text-anchor="middle" font-size="11" fill="#475569">${escapeXml(tb.schoolName)} · Hệ góc chiếu thứ nhất (TCVN)</text>
      <text x="${(col2 + x0 + tw) / 2}" y="${y0 + 23}" text-anchor="middle" font-weight="700">Tỷ lệ ${escapeXml(tb.scale)}</text>
      <!-- 1st-angle projection frustum symbol -->
      <polygon points="${col2 + 18},${y0 + 51} ${col2 + 40},${y0 + 45} ${col2 + 40},${y0 + 69} ${col2 + 18},${y0 + 63}" fill="none" stroke="#0f172a" stroke-width="1.2"/>
      <circle cx="${col2 + 64}" cy="${y0 + 57}" r="12" fill="none" stroke="#0f172a" stroke-width="1.2"/>
      <circle cx="${col2 + 64}" cy="${y0 + 57}" r="5.5" fill="none" stroke="#0f172a" stroke-width="1.2"/>
      <text x="${x0 + tw - 12}" y="${y0 + 62}" text-anchor="end" font-size="11" font-weight="700">${escapeXml(tb.exerciseCode)}</text>
    </g>`;
  }

  wrapper.innerHTML = bg + innerContent + tbSvg;
  const serialized = new XMLSerializer().serializeToString(wrapper);
  return { svgString: serialized, totalW, totalH };
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case "'": return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSvgFile(
  svgEl: SVGSVGElement,
  width: number,
  height: number,
  includeTitleBlock: boolean,
  tb: TitleBlockInfo,
  filename: string,
): Promise<void> {
  const { svgString } = buildExportSvgString(svgEl, width, height, includeTitleBlock, tb);
  triggerDownload(new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' }), filename);
}

async function svgToPngDataUrl(svgString: string, w: number, h: number, scale = 3): Promise<string> {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Không thể chuyển SVG sang PNG.'));
      i.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function exportPngFile(
  svgEl: SVGSVGElement,
  width: number,
  height: number,
  includeTitleBlock: boolean,
  tb: TitleBlockInfo,
  filename: string,
): Promise<void> {
  const { svgString, totalW, totalH } = buildExportSvgString(svgEl, width, height, includeTitleBlock, tb);
  const dataUrl = await svgToPngDataUrl(svgString, totalW, totalH, 3);
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  triggerDownload(blob, filename);
}

export async function exportA4PdfFile(
  svgEl: SVGSVGElement,
  width: number,
  height: number,
  includeTitleBlock: boolean,
  tb: TitleBlockInfo,
  filename: string,
): Promise<void> {
  const { svgString, totalW, totalH } = buildExportSvgString(svgEl, width, height, includeTitleBlock, tb);
  const dataUrl = await svgToPngDataUrl(svgString, totalW, totalH, 2.5);
  const landscape = totalW >= totalH;
  const doc = new jsPDF({
    orientation: landscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 8;
  const availW = pageW - margin * 2;
  const availH = pageH - margin * 2;
  const ratio = Math.min(availW / totalW, availH / totalH);
  const drawW = totalW * ratio;
  const drawH = totalH * ratio;
  const offsetX = (pageW - drawW) / 2;
  const offsetY = (pageH - drawH) / 2;
  doc.addImage(dataUrl, 'PNG', offsetX, offsetY, drawW, drawH);
  doc.save(filename);
}
