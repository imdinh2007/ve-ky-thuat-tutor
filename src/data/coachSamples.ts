import type { StrategyCard } from '../types/exercise';

export const OFFLINE_STRATEGY_SAMPLES: StrategyCard[] = [
  {
    id: 'sample-h-saddle',
    title: 'Mẫu 1: Khối đối xứng chữ H có vòm bán nguyệt R17 & lỗ Ø20',
    createdAt: Date.now() - 86400000,
    imageName: 'Mau-De-Thi-UEH-Hinh-Cat-1.png',
    step1Structure:
      'Khối đặc bên ngoài dạng hình hộp đối xứng (80 × 40 × 40) bị khoét rãnh thắt eo 2 bên hông (bậc trên 60). Bên trong gồm 2 phần RỖNG giao nhau: hầm vòm bán nguyệt R17 chạy suốt chiều sâu Z từ đáy lên và lỗ trụ tròn Ø20 đâm thẳng đứng từ mặt đỉnh xuống chạm vòm.',
    step2Projection:
      'Dùng hệ góc chiếu thứ nhất (TCVN / ISO-E) và đường nghiêng 45° ở góc dưới phải để chuyển toàn bộ tọa độ chiều sâu Z của miệng vòm R17, lỗ Ø20 và bậc 60 từ P₂ sang P₃. Tuyệt đối KHÔNG cần mặt phẳng phụ trợ β vì đây là bài vật thể kỹ thuật (không phải HHH điểm–đường–mặt).',
    step3SectionChoice:
      '• Trên P₁: Vẽ Hình cắt đứng toàn phần (chuyển toàn bộ nét đứt của lỗ Ø20 & vòm R17 thành nét liền đậm, gạch 45° hai mảng thành đặc).\n• Trên P₃: Vẽ Cắt bán phần (½ trái là hình chiếu BỎ nét đứt, ½ phải là hình cắt gạch 45°, phân cách bằng trục đối xứng gạch-chấm mảnh).',
    step4DangerPoints:
      'Cẩn thận giao tuyến 2 mặt trụ Ø20 ∩ R17! Đường giao trên P₁ KHÔNG phải đoạn thẳng ngang mà là một đường cong yên ngựa nhẹ (lấy ít nhất 3 điểm: mép trái, mép phải trên thành lỗ, và đỉnh giữa trên trục đối xứng).',
    step5Checklist: [
      'Không gạch mặt cắt xuyên qua lỗ Ø20 hoặc vòm R17.',
      'Đường phân cách giữa ½ chiếu và ½ cắt trên P₃ là nét gạch-chấm mảnh.',
      'Nửa hình chiếu bên trái trên P₃ đã xóa hết nét đứt bị lặp.',
      'Mũi tên kích thước nhọn chuẩn 3:1, chữ số không bị trục tâm cắt ngang.',
      'Đã tách rõ 3 nhóm kích thước: Định khối (80, 40, 40), Định vị (10, 10), Định hình (60, R17, Ø20).',
      'Khung tên ghi đầy đủ tên bài, tỷ lệ 1:1 và ký hiệu góc chiếu thứ 1.',
    ],
    recommendedModule: 'm4',
  },
  {
    id: 'sample-cone-cut',
    title: 'Mẫu 2: Hình nón tròn xoay khoét bậc trái & vát xiên phải',
    createdAt: Date.now() - 43200000,
    imageName: 'Mau-De-Thi-Giao-Tuyen-Non.png',
    step1Structure:
      'Khối gốc là hình nón tròn xoay đặc đứng thẳng. Bị cắt bởi 2 cụm mặt phẳng: (1) rãnh bậc vuông góc bên trái gồm 1 mặt phẳng đứng song song trục và 1 mặt phẳng ngang vuông góc trục; (2) một lát cắt nghiêng bên phải xuyên qua gần đỉnh nón.',
    step2Projection:
      'Dùng phương pháp mặt phẳng cắt ngang phụ trợ (vòng tròn đồng tâm trên P₂) kết hợp đường nghiêng 45° sang P₃. Lấy tối thiểu 5 cao độ đặc biệt: đỉnh vết cắt, điểm chuyển tiếp bậc, 2 điểm trung gian trên nhánh cong, và chân đáy.',
    step3SectionChoice:
      'Bài yêu cầu dựng đầy đủ 3 hình chiếu (P₁, P₂, P₃) — KHÔNG cắt bán phần hay mặt cắt rời. Tập trung phân biệt nét thấy (phần phía trước) và nét khuất nếu bị chóp che.',
    step4DangerPoints:
      '• Mặt phẳng đứng song song trục nón → đường HYPERBOL (cong!).\n• Mặt phẳng ngang → cung TRÒN trên P₂ (đoạn thẳng trên P₁, P₃).\n• Mặt phẳng xiên cắt qua tất cả đường sinh → cung ELIP (không nối thẳng!).',
    step5Checklist: [
      'Đủ ít nhất 5 điểm gióng chính xác cho mỗi nhánh cong Hyperbol / Elip.',
      'Dùng thước cong / đường spline mượt, không vẽ gấp khúc bằng thước thẳng.',
      'Điểm cao nhất (đỉnh hyperbol) nằm đúng trên trục đối xứng của P₃.',
      'Giữ nét mảnh cho các vòng tròn phụ trợ trên P₂ nếu đề yêu cầu trình bày cách dựng.',
      'Kiểm tra tính đối xứng hoàn toàn qua trục giữa trên P₂ và P₃.',
      'Không còn đường nét đứt thừa tại phần thịt đã bị cắt bỏ.',
    ],
    recommendedModule: 'm2',
  },
];
