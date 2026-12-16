import { z } from 'zod';

const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

export const storeInformationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Tên cửa hàng phải có ít nhất 2 ký tự')
    .max(150, 'Tên cửa hàng không vượt quá 150 ký tự'),
  phone: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || PHONE_REGEX.test(val.replace(/[\s\-.]/g, '')),
      'Số điện thoại không đúng định dạng (VD: 0987654321)'
    ),
  email: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      'Email cửa hàng không đúng định dạng'
    ),
  address: z.string().trim().max(500, 'Địa chỉ không vượt quá 500 ký tự').optional(),
  logoUrl: z
    .string()
    .trim()
    .max(500, 'Đường dẫn logo không vượt quá 500 ký tự')
    .optional()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      'Đường dẫn logo phải bắt đầu bằng http:// hoặc https://'
    ),
  description: z.string().trim().max(500, 'Mô tả không vượt quá 500 ký tự').optional(),
});
