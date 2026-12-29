import { z } from 'zod';
import { CATALOG_STATUS, PRODUCT_TYPES } from '@/utils/constants';
import { parsePriceDigits } from '@/utils/formatters';

export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên sản phẩm')
    .max(200, 'Tên sản phẩm không vượt quá 200 ký tự'),
  sku: z.string().trim().max(100, 'Mã SKU không vượt quá 100 ký tự').optional(),
  categoryId: z.string().optional(),
  unitId: z.string().min(1, 'Vui lòng chọn đơn vị tính'),
  sellingPriceText: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập giá bán')
    .refine((val) => {
      const num = parsePriceDigits(val);
      return !Number.isNaN(num) && num >= 0;
    }, 'Giá bán phải là số không âm'),
  productType: z.enum([PRODUCT_TYPES.DIRECT_SALE, PRODUCT_TYPES.MADE_TO_ORDER], {
    required_error: 'Vui lòng chọn loại sản phẩm',
  }),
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
  minimumStock: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || (!Number.isNaN(Number(val)) && Number(val) >= 0),
      'Ngưỡng tồn tối thiểu phải là số không âm'
    ),
  description: z.string().trim().max(5000, 'Mô tả không vượt quá 5000 ký tự').optional(),
});

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên danh mục')
    .max(150, 'Tên danh mục không vượt quá 150 ký tự'),
  description: z.string().trim().max(500, 'Mô tả không vượt quá 500 ký tự').optional(),
  sortOrder: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || (/^\d+$/.test(val) && Number(val) >= 0), 'Thứ tự phải là số nguyên không âm'),
  status: z.enum([CATALOG_STATUS.ACTIVE, CATALOG_STATUS.INACTIVE]).default(CATALOG_STATUS.ACTIVE),
});
