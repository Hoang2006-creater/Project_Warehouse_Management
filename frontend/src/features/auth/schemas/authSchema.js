import { z } from 'zod';

const vietnamPhoneRegex = /^(0|\+84)[0-9]{9,10}$/;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập email')
    .email('Email không đúng định dạng'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập họ và tên')
      .min(2, 'Họ và tên phải có ít nhất 2 ký tự')
      .max(100, 'Họ và tên không được vượt quá 100 ký tự'),
    email: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập email')
      .email('Email không đúng định dạng')
      .max(255, 'Email không được vượt quá 255 ký tự'),
    phone: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          const cleaned = val.replace(/[\s\-.]/g, '');
          return vietnamPhoneRegex.test(cleaned);
        },
        { message: 'Số điện thoại không đúng định dạng (VD: 0987654321)' }
      ),
    password: z
      .string()
      .min(1, 'Vui lòng nhập mật khẩu')
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
      .max(72, 'Mật khẩu không được vượt quá 72 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng nhập xác nhận mật khẩu'),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'Vui lòng đồng ý với điều khoản sử dụng và chính sách bảo mật',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu xác nhận không khớp',
  });
