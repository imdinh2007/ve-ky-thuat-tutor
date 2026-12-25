import { useEffect, useRef, useState } from 'react';
import { Download, FileImage, FileText, X } from 'lucide-react';
import { exportA4PdfFile, exportPngFile, exportSvgFile } from '../../services/exportService';
import type { TitleBlockInfo } from '../../types/exercise';

export interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  titleBlock: TitleBlockInfo;
  onUpdateTitleBlock: (patch: Partial<TitleBlockInfo>) => void;
  getCanvas: () => { svg: SVGSVGElement | null; width: number; height: number };
  activeTitle: string;
}

export function ExportModal({
  open,
  onClose,
  titleBlock,
  onUpdateTitleBlock,
  getCanvas,
  activeTitle,
}: ExportModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [includeTb, setIncludeTb] = useState(true);
  const [tb, setTb] = useState<TitleBlockInfo>({ ...titleBlock, drawingTitle: activeTitle || titleBlock.drawingTitle });
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setTb({ ...titleBlock, drawingTitle: activeTitle || titleBlock.drawingTitle });
      setStatus(null);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open, titleBlock, activeTitle]);

  const runExport = async (fmt: 'png' | 'svg' | 'pdf') => {
    const { svg, width, height } = getCanvas();
    if (!svg) {
      setStatus('Chế độ hiện tại không có bảng vẽ SVG để xuất. Hãy mở một bài tập 2D hoặc Bảng vẽ tự do.');
      return;
    }
    setBusy(true);
    setStatus(null);
    onUpdateTitleBlock(tb);
    const slug = (tb.exerciseCode || 'bai-ve').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
    try {
      if (fmt === 'png') {
        await exportPngFile(svg, width, height, includeTb, tb, `${slug}.png`);
        setStatus('Đã xuất ảnh PNG độ phân giải cao (3x DPI)!');
      } else if (fmt === 'svg') {
        await exportSvgFile(svg, width, height, includeTb, tb, `${slug}.svg`);
        setStatus('Đã xuất tệp Vector SVG!');
      } else {
        await exportA4PdfFile(svg, width, height, includeTb, tb, `${slug}-A4.pdf`);
        setStatus('Đã xuất PDF khổ A4 chuẩn TCVN!');
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Lỗi xuất tệp.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="export-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-full max-w-lg"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Download className="h-5 w-5 text-blue-700" />
          <h1 id="export-title" className="text-base font-bold text-slate-900">
            Xuất bài vẽ PNG / SVG / PDF A4
          </h1>
        </div>
        <button type="button" aria-label="Đóng" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70">
          <X className="h-4 w-4" />
        </button>
      </div>

      <form method="dialog" onSubmit={(e) => e.preventDefault()} className="space-y-3.5 p-5 text-xs">
        <label htmlFor="exp-include-tb" className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-800">
          <input
            id="exp-include-tb"
            name="includeTitleBlock"
            type="checkbox"
            checked={includeTb}
            onChange={(e) => setIncludeTb(e.target.checked)}
          />
          Đóng khung bản vẽ &amp; Khung tên chuẩn TCVN (kèm ký hiệu góc chiếu thứ 1)
        </label>

        {includeTb && (
          <div className="grid grid-cols-2 gap-2.5">
            <label htmlFor="exp-title" className="col-span-2">
              <span className="mb-1 block font-semibold text-slate-700">Tên bài vẽ</span>
              <input
                id="exp-title"
                name="drawingTitle"
                type="text"
                value={tb.drawingTitle}
                onChange={(e) => setTb({ ...tb, drawingTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label htmlFor="exp-student">
              <span className="mb-1 block font-semibold text-slate-700">Người vẽ (Sinh viên)</span>
              <input
                id="exp-student"
                name="studentName"
                type="text"
                value={tb.studentName}
                onChange={(e) => setTb({ ...tb, studentName: e.target.value })}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label htmlFor="exp-class">
              <span className="mb-1 block font-semibold text-slate-700">Lớp</span>
              <input
                id="exp-class"
                name="className"
                type="text"
                value={tb.className}
                onChange={(e) => setTb({ ...tb, className: e.target.value })}
                placeholder="VD: K50-..."
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label htmlFor="exp-code">
              <span className="mb-1 block font-semibold text-slate-700">Mã bài / Ký hiệu</span>
              <input
                id="exp-code"
                name="exerciseCode"
                type="text"
                value={tb.exerciseCode}
                onChange={(e) => setTb({ ...tb, exerciseCode: e.target.value })}
                className="font-mono-tech w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label htmlFor="exp-scale">
              <span className="mb-1 block font-semibold text-slate-700">Tỷ lệ</span>
              <select
                id="exp-scale"
                name="scale"
                value={tb.scale}
                onChange={(e) => setTb({ ...tb, scale: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="1:1">1:1</option>
                <option value="1:2">1:2</option>
                <option value="2:1">2:1</option>
              </select>
            </label>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => void runExport('png')}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
          >
            <FileImage className="h-5 w-5 text-blue-700" />
            <span>PNG (3x DPI)</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runExport('svg')}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 hover:border-teal-400 hover:bg-teal-50/40"
          >
            <Download className="h-5 w-5 text-teal-700" />
            <span>Vector SVG</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runExport('pdf')}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 hover:border-amber-400 hover:bg-amber-50/40"
          >
            <FileText className="h-5 w-5 text-amber-700" />
            <span>PDF Khổ A4</span>
          </button>
        </div>

        {status && (
          <p className="rounded-lg bg-slate-100 px-3 py-2 text-center font-medium text-slate-800">{status}</p>
        )}
      </form>
    </dialog>
  );
}
