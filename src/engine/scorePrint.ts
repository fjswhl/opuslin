// Use the full-page engraving, including the score's original attribution.
// Render one page at a time so music fonts and glyphs look identical in PDF
// readers and printers that have no notation fonts installed.
export type Paper = 'A4' | 'Letter';
const paperSize = { A4: [595, 842], Letter: [612, 792] };
export type PrintedScore = { paper: Paper; images: Blob[] };
export interface PrintInfo {
  title: string;
  key: string;
  credit: string;
}

export async function renderPaper(
  pages: string[],
  paper: Paper,
  info: PrintInfo,
  signal: AbortSignal,
  progress: (page: number) => void,
  preview = false,
): Promise<PrintedScore> {
  const [w, h] = paperSize[paper];
  const canvas = document.createElement('canvas');
  const scale = preview ? 1 : 3;
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx || pages.length === 0) throw Error('No pages');
  ctx.scale(scale, scale);
  const images: Blob[] = [];
  try {
    for (const page of pages) {
      signal.throwIfAborted();
      const root = new DOMParser().parseFromString(page, 'image/svg+xml').documentElement;
      if (root.localName !== 'svg') throw Error('Invalid engraving');
      root.setAttribute('width', String((w - 36) * scale));
      root.setAttribute('height', String((h - 84) * scale));
      root.setAttribute('preserveAspectRatio', 'xMidYMin meet');
      const url = URL.createObjectURL(
        new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' }),
      );
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        signal.throwIfAborted();
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 18, 46, w - 36, h - 84);
      } finally {
        URL.revokeObjectURL(url);
      }
      ctx.fillStyle = '#222';
      ctx.font = 'bold 11px serif';
      ctx.textAlign = 'left';
      ctx.fillText(info.title, 26, 28, w * 0.56);
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(info.key, w - 26, 28, w * 0.34);
      ctx.font = '8px sans-serif';
      ctx.fillText(images.length + 1 + ' / ' + pages.length, w - 26, h - 20, 48);
      ctx.textAlign = 'left';
      ctx.fillText(info.credit, 26, h - 20, w - 110);
      images.push(
        await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (blob) =>
              blob?.type === 'image/jpeg' ? resolve(blob) : reject(Error('Image encoding failed')),
            'image/jpeg',
            0.96,
          ),
        ),
      );
      progress(images.length);
      if (preview) break;
    }
    return { paper, images };
  } finally {
    canvas.width = canvas.height = 0;
  }
}

// A PDF page only needs a JPEG XObject and a scale transform. All streams
// except the JPEGs are ASCII, so string lengths are byte offsets.
export function scorePdf({ paper, images }: PrintedScore) {
  const [w, h] = paperSize[paper];
  const chunks: BlobPart[] = [];
  const positions: number[] = [];
  let cursor = 0;
  function append(block: Blob | string) {
    chunks.push(block);
    cursor += typeof block === 'string' ? block.length : block.size;
  }
  function object(body: string, stream?: Blob) {
    positions.push(cursor);
    append(positions.length + ' 0 obj\n' + body + '\n');
    if (stream) {
      append('stream\n');
      append(stream);
      append('\nendstream\n');
    }
    append('endobj\n');
  }
  append('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  const ids = images.map((_, i) => 3 + i * 3 + ' 0 R').join(' ');
  object('<< /Type /Pages /Kids [' + ids + '] /Count ' + images.length + ' >>');
  for (const img of images) {
    const n = positions.length + 1;
    object(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        w +
        ' ' +
        h +
        '] /Resources << /XObject << /Score ' +
        (n + 1) +
        ' 0 R >> >> /Contents ' +
        (n + 2) +
        ' 0 R >>',
    );
    object(
      '<< /Type /XObject /Subtype /Image /Width ' +
        3 * w +
        ' /Height ' +
        3 * h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
        img.size +
        ' >>',
      img,
    );
    const paint = new Blob(['q ' + w + ' 0 0 ' + h + ' 0 0 cm /Score Do Q']);
    object('<< /Length ' + paint.size + ' >>', paint);
  }
  const start = cursor;
  append('xref\n0 ' + (positions.length + 1) + '\n0000000000 65535 f \n');
  for (const position of positions) append(String(position).padStart(10, '0') + ' 00000 n \n');
  append(
    'trailer\n<< /Root 1 0 R /Size ' +
      (positions.length + 1) +
      ' >>\nstartxref\n' +
      start +
      '\n%%EOF\n',
  );
  return new Blob(chunks, { type: 'application/pdf' });
}

export async function printScore({ paper, images }: PrintedScore, signal: AbortSignal) {
  const host = document.createElement('div');
  const style = document.createElement('style');
  style.textContent =
    '.opuslin-paper{display:none}@media print{@page{size:' +
    paper +
    ';margin:0}body>*:not(.opuslin-paper){display:none!important}body{overflow:visible!important;padding:0!important;margin:0!important}.opuslin-paper{display:block}.opuslin-paper img{display:block;width:100%;break-after:page}.opuslin-paper img:last-child{break-after:auto}}';
  host.className = 'opuslin-paper';
  host.append(style);
  const urls = images.map((img) => URL.createObjectURL(img));
  function clear() {
    host.remove();
    urls.forEach((url) => {
      URL.revokeObjectURL(url);
    });
    window.removeEventListener('afterprint', clear);
  }
  try {
    await Promise.all(
      urls.map((url) => {
        const img = new Image();
        img.src = url;
        host.append(img);
        return img.decode();
      }),
    );
    signal.throwIfAborted();
    document.body.append(host);
    window.addEventListener('afterprint', clear, { once: true });
    window.print();
  } catch (e) {
    clear();
    throw e;
  }
}
