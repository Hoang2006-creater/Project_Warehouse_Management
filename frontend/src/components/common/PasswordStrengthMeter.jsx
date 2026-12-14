import { cn } from '@/lib/utils';

function evaluatePasswordStrength(password) {
  if (!password) {
    return {
      score: 0,
      label: 'Tối thiểu 8 ký tự',
      barColor: 'bg-outline-variant/40',
      textColor: 'text-outline',
    };
  }

  let points = 0;
  if (password.length >= 8) points += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) points += 1;

  if (password.length < 8) {
    return {
      score: 1,
      label: 'Yếu — cần tối thiểu 8 ký tự',
      barColor: 'bg-error',
      textColor: 'text-error',
    };
  }

  if (points <= 2) {
    return {
      score: 2,
      label: 'Trung bình — nên thêm chữ hoa, số hoặc ký tự đặc biệt',
      barColor: 'bg-amber-500',
      textColor: 'text-amber-700',
    };
  }

  if (points === 3) {
    return {
      score: 3,
      label: 'Khá tốt — mật khẩu an toàn',
      barColor: 'bg-brand-primary',
      textColor: 'text-primary',
    };
  }

  return {
    score: 4,
    label: 'Rất tốt — tối thiểu 8 ký tự',
    barColor: 'bg-primary',
    textColor: 'text-primary',
  };
}

export function PasswordStrengthMeter({ password }) {
  const { score, label, barColor, textColor } = evaluatePasswordStrength(password);

  return (
    <div className="mt-2 space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={cn(
              'h-1.5 rounded-full transition-colors duration-200',
              score >= segment ? barColor : 'bg-surface-container-highest'
            )}
          />
        ))}
      </div>
      <p className={cn('text-label-sm', textColor)}>Độ mạnh mật khẩu: {label}</p>
    </div>
  );
}
