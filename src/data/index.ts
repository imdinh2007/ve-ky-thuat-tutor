import { MODULE1_DESCRIPTIVE_GEO, MODULE1_MULTI_SOLIDS } from './module1';
import { MODULE2_EXERCISES } from './module2';
import { MODULE3_BT05_EXERCISES } from './module3';
import { MODULE4_SECTION_EXERCISES } from './module4';
import { MODULE5_EXERCISES } from './module5';
import { MODULE6_DIMENSIONING_EXERCISES, MODULE6_TANGENCY_EXERCISES } from './module6';
import { MISTAKE_EXERCISES } from './mistakes';
import type { Exercise, ModuleId } from '../types/exercise';

export const BUILTIN_EXERCISES: Exercise[] = [
  ...MODULE1_MULTI_SOLIDS,
  ...MODULE1_DESCRIPTIVE_GEO,
  ...MODULE2_EXERCISES,
  ...MODULE3_BT05_EXERCISES,
  ...MODULE4_SECTION_EXERCISES,
  ...MODULE5_EXERCISES,
  ...MODULE6_DIMENSIONING_EXERCISES,
  ...MODULE6_TANGENCY_EXERCISES,
  ...MISTAKE_EXERCISES,
];

export interface ModuleNavItem {
  id: ModuleId;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
  badge?: string;
}

export const MODULE_NAV: ModuleNavItem[] = [
  {
    id: 'm1',
    code: 'M1',
    title: '1 Chiếu → Nhiều Khối & HHH',
    shortTitle: 'Đa nghiệm & HHH',
    description: 'Phá bẫy H1–H6 + Giao điểm α(a//b)×d & Thấy–Khuất',
  },
  {
    id: 'm2',
    code: 'M2',
    title: 'Cặp Đôi Cắt Khối (Đa diện vs Tròn xoay)',
    shortTitle: 'Cặp đôi cắt khối',
    description: '4 cặp đối chiếu PDF Trang 2–5 + Lăng trụ A–B–C',
  },
  {
    id: 'm3',
    code: 'M3',
    title: 'Hình Chiếu Thứ 3 — BT-05 (10 Bài)',
    shortTitle: 'BT-05 (10 bài)',
    description: 'Vẽ trên lưới chấm & chấm điểm tự động Xanh/Đỏ/Vàng',
  },
  {
    id: 'm4',
    code: 'M4',
    title: 'Hình Cắt Đứng & Bán Phần (½–½)',
    shortTitle: 'Cắt đứng & ½–½',
    description: 'Bài 1A, 1B & Khối chữ H yên ngựa',
  },
  {
    id: 'm5',
    code: 'M5',
    title: 'Mặt Cắt Rời (A–A, B–B) & Riêng Phần',
    shortTitle: 'A–A, B–B & Cục bộ',
    description: 'Phân biệt Mặt cắt vs Hình cắt & Trục đặc',
  },
  {
    id: 'm6',
    code: 'M6',
    title: 'Ghi Kích Thước TCVN & Vẽ Nối Tiếp',
    shortTitle: 'Kích thước & Nối tiếp',
    description: '3 màu KT, Đèn bàn, Móc treo & Quạt điện',
  },
  {
    id: 'free',
    code: '✎',
    title: 'Bảng Vẽ Tự Do (Free Sketch)',
    shortTitle: 'Bảng vẽ tự do',
    description: 'Vẽ phác nhanh với đủ 8 công cụ TCVN',
  },
  {
    id: 'mistakes',
    code: '!',
    title: 'Soi Lỗi TCVN (6 Bẫy Thi)',
    shortTitle: 'Soi lỗi TCVN',
    description: 'Click tìm lỗi sai & so sánh bản sửa đúng',
  },
  {
    id: 'coach',
    code: '★',
    title: 'Phác Đồ Đề Bất Kỳ (AI Coach)',
    shortTitle: 'Phác đồ AI',
    description: 'Upload/Ctrl+V ảnh đề → 5 bước + vẽ đè lên nền',
  },
  {
    id: 'ai-library',
    code: '✦',
    title: 'Kho Bài Tập AI',
    shortTitle: 'Kho bài tập AI',
    description: 'Bài tập tự tạo bằng OpenCode Go / Gemini & Pack JSON',
  },
];

export {
  MODULE1_MULTI_SOLIDS,
  MODULE1_DESCRIPTIVE_GEO,
  MODULE2_EXERCISES,
  MODULE3_BT05_EXERCISES,
  MODULE4_SECTION_EXERCISES,
  MODULE5_EXERCISES,
  MODULE6_DIMENSIONING_EXERCISES,
  MODULE6_TANGENCY_EXERCISES,
  MISTAKE_EXERCISES,
};
