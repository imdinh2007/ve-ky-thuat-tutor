import { useEffect, useRef } from 'react';
import { Printer, X } from 'lucide-react';

export function CheatSheetModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cheatsheet-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-full max-w-4xl"
    >
      <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
        <h1 id="cheatsheet-title" className="text-base font-bold text-slate-900">
          Tờ Phao Tư Duy TCVN (1 Trang A4)
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Printer className="h-3.5 w-3.5" /> In / Lưu PDF 1 trang A4
          </button>
          <button type="button" aria-label="Đóng" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div id="cheat-sheet-print-area" className="scroller overflow-y-auto bg-white p-5 text-[11px] leading-snug text-slate-900">
        <div className="mb-3 flex items-center justify-between border-b-2 border-slate-900 pb-2">
          <div>
            <h2 className="text-base font-extrabold tracking-tight">TỜ PHAO TƯ DUY VẼ KỸ THUẬT &amp; HÌNH HỌA — TCVN</h2>
            <p className="text-[10.5px] text-slate-600">Hệ góc chiếu thứ nhất (ISO-E) · Ôn thi cuối kỳ UEH</p>
          </div>
          <svg width="86" height="32" viewBox="0 0 86 32" aria-label="Ký hiệu góc chiếu thứ 1">
            <polygon points="8,10 32,4 32,28 8,22" fill="none" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="58" cy="16" r="11" fill="none" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="58" cy="16" r="5" fill="none" stroke="#0f172a" strokeWidth="1.4" />
            <line x1="2" y1="16" x2="76" y2="16" stroke="#475569" strokeWidth="0.7" strokeDasharray="6 2 1 2" />
          </svg>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-slate-300 p-2.5">
            <h3 className="font-bold text-blue-800">1. Quy ước 4 nét TCVN cốt lõi</h3>
            <ul className="mt-1.5 space-y-1.5">
              <li className="flex items-center gap-2">
                <svg width="56" height="8"><line x1="0" y1="4" x2="56" y2="4" stroke="#0f172a" strokeWidth="2.6" /></svg>
                <span><strong>Liền đậm (b):</strong> Cạnh thấy, đường bao thấy</span>
              </li>
              <li className="flex items-center gap-2">
                <svg width="56" height="8"><line x1="0" y1="4" x2="56" y2="4" stroke="#b45309" strokeWidth="1.4" strokeDasharray="6 3" /></svg>
                <span><strong>Nét đứt:</strong> Cạnh khuất, lỗ khuất</span>
              </li>
              <li className="flex items-center gap-2">
                <svg width="56" height="8"><line x1="0" y1="4" x2="56" y2="4" stroke="#334155" strokeWidth="1" strokeDasharray="10 3 2 3" /></svg>
                <span><strong>Gạch-chấm mảnh:</strong> Trục tâm, trục đối xứng</span>
              </li>
              <li className="flex items-center gap-2">
                <svg width="56" height="8"><line x1="0" y1="4" x2="56" y2="4" stroke="#0f766e" strokeWidth="1" /></svg>
                <span><strong>Liền mảnh / Lượn sóng:</strong> Đường gióng, KT, cắt cục bộ</span>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border border-slate-300 p-2.5">
            <h3 className="font-bold text-teal-800">2. Hệ góc chiếu thứ nhất &amp; Tia 45°</h3>
            <p className="mt-1">
              • <strong>P₁ (Đứng, trên trái):</strong> nhìn từ TRƯỚC vào (X × Y)<br />
              • <strong>P₂ (Bằng, dưới trái):</strong> nhìn từ TRÊN xuống (X × Z)<br />
              • <strong>P₃ (Cạnh, trên phải):</strong> nhìn từ TRÁI sang (Z × Y)<br />
              • Chiều sâu <strong>Z</strong> chuyển qua đường 45° ở góc dưới phải!
            </p>
          </div>

          <div className="rounded-lg border border-slate-300 p-2.5">
            <h3 className="font-bold text-amber-800">3. Bẫy Giao Tuyến (Đa diện vs Tròn xoay)</h3>
            <p className="mt-1">
              • <strong>Đa diện cắt mặt phẳng:</strong> luôn là đường THẲNG gấp khúc (đánh số đỉnh 1 → 2,3 → 4).<br />
              • <strong>Mặt trụ cắt xiên:</strong> ELIP (cung cong mượt!).<br />
              • <strong>Mặt nón cắt ∥ trục:</strong> HYPERBOL (cong!).<br />
              • <strong>Hai mặt trụ vuông góc (lỗ Ø ∩ vòm R):</strong> đường cong <strong>yên ngựa</strong> (không vẽ ngang thẳng!).
            </p>
          </div>

          <div className="rounded-lg border border-slate-300 p-2.5">
            <h3 className="font-bold text-blue-800">4. Cắt Toàn Phần · Bán Phần · Mặt Cắt Rời</h3>
            <p className="mt-1">
              • <strong>Cắt bán phần (½–½):</strong> ½ chiếu trái <strong>bỏ nét đứt</strong>; ½ cắt phải gạch 45°; ranh giới là <strong>trục gạch-chấm mảnh</strong>.<br />
              • <strong>Mặt cắt rời:</strong> CHỈ vẽ phần vật liệu chạm mặt phẳng cắt.<br />
              • <strong>Hình cắt:</strong> vật liệu bị cắt + cạnh thấy phía sau.<br />
              • <strong>KHÔNG gạch dọc:</strong> trục đặc, bu-lông, đinh tán, gân tăng cứng!
            </p>
          </div>

          <div className="rounded-lg border border-slate-300 p-2.5">
            <h3 className="font-bold text-teal-800">5. Ba nhóm Kích thước &amp; Lưu ý TCVN 5705</h3>
            <p className="mt-1">
              • <span className="font-bold text-blue-700">Định khối:</span> Dài × Rộng × Cao tổng thể.<br />
              • <span className="font-bold text-teal-700">Định vị:</span> Khoảng cách tâm lỗ / rãnh tới chuẩn.<br />
              • <span className="font-bold text-amber-700">Định hình:</span> Kích thước riêng (Ø, R, Cầu R, 45°).<br />
              • Không để trục tâm cắt qua số; không ghi chuỗi khép kín dư!
            </p>
          </div>

          <div className="rounded-lg border border-slate-300 p-2.5">
            <h3 className="font-bold text-slate-900">6. Công thức Vẽ nối tiếp nhanh</h3>
            <p className="mt-1">
              • <strong>Tiếp xúc NGOÀI (R₀ với R₁):</strong> bán kính cung quỹ tích = <strong>R₁ + R₀</strong><br />
              • <strong>Tiếp xúc TRONG (R₀ trong R₁):</strong> bán kính cung quỹ tích = <strong>|R₁ − R₀|</strong><br />
              • <strong>Thấy – Khuất HHH:</strong> Trên P₁ xét độ xa (Y thấp hơn trên P₂ ⇒ THẤY). Trên P₂ xét độ cao (Z cao hơn trên P₁ ⇒ THẤY).
            </p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
