import { LogOut, Mail, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLogoutMutation } from '@/features/auth/hooks/useAuth';
import { useAuthStore } from '@/features/auth/store/authStore';
import { AUTH_ROUTES } from '@/utils/constants';
import { formatRoleLabel, getInitials } from '@/utils/formatters';

export function UserDropdown() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logoutMutation = useLogoutMutation();

  if (!user) return null;

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      toast.success('Đăng xuất thành công');
    } catch {
      toast.info('Phiên đăng nhập đã được kết thúc');
    } finally {
      navigate(AUTH_ROUTES.LOGIN, { replace: true });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Menu tài khoản người dùng"
          className="flex items-center gap-2.5 rounded-full p-0.5 transition-all hover:ring-2 hover:ring-primary/20 focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <Avatar className="h-9 w-9">
            {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.fullName} />}
            <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[140px] truncate pr-1 text-title-md text-on-surface xl:inline">
            {user.fullName}
          </span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="truncate text-title-md text-on-surface">{user.fullName}</p>
            <p className="flex items-center gap-1.5 truncate text-label-sm text-on-surface-variant">
              <Mail className="h-3.5 w-3.5 shrink-0 text-outline" />
              <span className="truncate">{user.email}</span>
            </p>
            <p className="flex items-center gap-1.5 text-label-sm text-primary">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{formatRoleLabel(user.role)}</span>
            </p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => toast.info('Trang quản lý hồ sơ sẽ được triển khai ở giai đoạn tiếp theo.')}
        >
          <UserIcon className="h-4 w-4 text-on-surface-variant" />
          <span>Thông tin tài khoản</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
          className="text-error focus:bg-error-container/50 focus:text-error"
        >
          <LogOut className="h-4 w-4" />
          <span>{logoutMutation.isPending ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
