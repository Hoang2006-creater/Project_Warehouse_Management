import { z } from 'zod';
import { CATALOG_STATUS } from '@/utils/constants';

export const ingredientFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên nguyên liệu')
    .max(200, 'Tên nguyên liệu không vượt quá 200 ký tự'),
  code: z.string().trim().max(100, 'Mã nguyên liệu không vượt quá 100 ký tự').optional(),
  unitId: z.string().min(1, 'Vui lòng chọn đơn vị tính'),
  minimumStock: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || (!Number.isNaN(Number(val)) && Number(val) >= 0),
      'Ngưỡng tồn tối thiểu phải là số không âm'
    ),
  status: z.enum([CATALOG_STATUS.ACTIVE, CATALOG_STATUS.INACTIVE]).default(CATALOG_STATUS.ACTIVE),
  imageUrl: z
    .string()
    .trim()
    .max(500, 'Đường dẫn ảnh không vượt quá 500 ký tự')
    .optional()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      'Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://'
    ),
  description: z.string().trim().max(5000, 'Mô tả không vượt quá 5000 ký tự').optional(),
});
