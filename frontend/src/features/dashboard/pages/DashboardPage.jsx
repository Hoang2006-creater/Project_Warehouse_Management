import {
  Boxes,
  Calendar,
  Clock,
  Landmark,
  LogOut,
  Mail,
  MonitorSmartphone,
  Phone,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useCurrentUserQuery, useLogoutMutation } from '@/features/auth/hooks/useAuth';
import { useAuthStore } from '@/features/auth/store/authStore';
import { AUTH_ROUTES } from '@/utils/constants';
import {
  formatRoleLabel,
  formatShortDayMonth,
  formatStatusLabel,
  formatVietnamDateTime,
  getFirstName,
  getInitials,
  getVietnameseGreeting,
} from '@/utils/formatters';

const UPCOMING_MODULES = [
  {
    title: 'Bán hàng tại quầy (POS) & Đơn hàng',
    description:
      'Tạo đơn nhanh, quản lý giỏ hàng, lịch sử đơn hàng và đồng bộ trạng thái thanh toán theo thời gian thực.',
    icon: MonitorSmartphone,
    badge: 'Sắp triển khai',
    accentClass: 'bg-primary-fixed/40 text-primary',
  },
  {
    title: 'Quản lý kho & Nguyên liệu',
    description:
      'Theo dõi sản phẩm, công thức định lượng nguyên liệu, phiếu nhập xuất kho và tự động trừ kho sau khi bán.',
    icon: Boxes,
    badge: 'Sắp triển khai',
    accentClass: 'bg-tertiary-fixed/70 text-tertiary',
  },
  {
    title: 'Thanh toán VietQR & Đối soát SePay',
    description:
      'Kết nối tài khoản ngân hàng, sinh mã QR chung hoặc QR theo đơn hàng và tự động xác nhận giao dịch tiền vào.',
    icon: Landmark,
    badge: 'Sắp triển khai',
    accentClass: 'bg-primary-fixed/40 text-on-primary-fixed-variant',
  },
  {
    title: 'Trợ lý kinh doanh AI',
    description:
      'Dự báo nguyên liệu sắp hết, phân tích xu hướng sản phẩm bán chạy và đề xuất số lượng cần nhập hàng.',
    icon: Sparkles,
    badge: 'AI · Giai đoạn sau',
    accentClass: 'bg-secondary-fixed text-secondary',
  },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const storeUser = useAuthStore((s) => s.user);
  const { data: liveUser } = useCurrentUserQuery();
  const logoutMutation = useLogoutMutation();

  const user = liveUser ?? storeUser;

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

  if (!user) {
    return null;
  }

  return (
    <DashboardLayout>
      {/* Welcome Header matching Stitch 01 - Dashboard Desktop & 02 - Mobile */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[28px] sm:leading-[36px]">
              {getVietnameseGreeting()}, {getFirstName(user.fullName)}!
            </h1>
            <p className="mt-0.5 text-body-md text-on-surface-variant">
              Chào mừng bạn đến với hệ thống quản lý bán hàng và tồn kho Sổ Quầy.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-10 items-center gap-2 rounded-[10px] border border-outline-variant/70 bg-surface-container-lowest px-3.5 text-label-md text-on-surface shadow-sm">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="tabular-nums">Hôm nay · {formatShortDayMonth()}</span>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
              className="h-10 rounded-[10px] border-outline-variant/70 text-error hover:border-error/40 hover:bg-error-container/40 hover:text-error"
            >
              <LogOut className="h-4 w-4" />
              <span>{logoutMutation.isPending ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Authenticated Account Profile Card (Real Backend Data) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-outline-variant/60 bg-gradient-to-br from-primary via-primary to-on-primary-fixed-variant p-6 text-on-primary shadow-sm lg:col-span-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <Avatar className="h-14 w-14 border-2 border-on-primary/30">
                {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.fullName} />}
                <AvatarFallback className="bg-on-primary/15 text-headline-sm text-on-primary">
                  {getInitials(user.fullName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-label-sm text-primary-fixed">Tài khoản đang đăng nhập</p>
                <h2 className="truncate text-headline-md text-on-primary">{user.fullName}</h2>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-on-primary/15 px-3 py-1 text-label-sm text-on-primary">
              <ShieldCheck className="h-3.5 w-3.5 text-primary-fixed" />
              {formatRoleLabel(user.role)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/25 px-3 py-1 text-label-sm text-primary-fixed">
              <UserCheck className="h-3.5 w-3.5" />
              {formatStatusLabel(user.status)}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-headline-sm text-on-surface">Thông tin phiên xác thực</h2>
            <Badge variant="primary">Giai đoạn 1 · Auth &amp; Base</Badge>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-surface-container-low/60 p-3.5">
              <dt className="flex items-center gap-1.5 text-label-sm text-outline">
                <Mail className="h-3.5 w-3.5" />
                Email đăng nhập
              </dt>
              <dd className="mt-1 truncate text-title-md text-on-surface">{user.email}</dd>
            </div>

            <div className="rounded-xl bg-surface-container-low/60 p-3.5">
              <dt className="flex items-center gap-1.5 text-label-sm text-outline">
                <Phone className="h-3.5 w-3.5" />
                Số điện thoại
              </dt>
              <dd className="mt-1 text-title-md tabular-nums text-on-surface">
                {user.phone || 'Chưa cập nhật'}
              </dd>
            </div>

            <div className="rounded-xl bg-surface-container-low/60 p-3.5">
              <dt className="flex items-center gap-1.5 text-label-sm text-outline">
                <Clock className="h-3.5 w-3.5" />
                Đăng nhập gần nhất
              </dt>
              <dd className="mt-1 text-title-md tabular-nums text-on-surface">
                {formatVietnamDateTime(user.lastLoginAt)}
              </dd>
            </div>

            <div className="rounded-xl bg-surface-container-low/60 p-3.5">
              <dt className="flex items-center gap-1.5 text-label-sm text-outline">
                <Store className="h-3.5 w-3.5" />
                Cửa hàng liên kết
              </dt>
              <dd className="mt-1 text-title-md text-on-surface-variant">
                Chưa thiết lập (Giai đoạn tiếp theo)
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Empty State Workspace for Future Business Modules (No Fake Revenue/Bank Data) */}
      <section className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/40 pb-4">
          <div>
            <h2 className="text-headline-md text-on-surface">Các phân hệ nghiệp vụ sắp ra mắt</h2>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Hệ thống hiện đang ở Giai đoạn 1 (Xác thực &amp; Nền tảng). Chưa có dữ liệu doanh thu,
              giao dịch ngân hàng hay tồn kho được khởi tạo.
            </p>
          </div>
          <Badge variant="outline">Empty State</Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {UPCOMING_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="flex flex-col justify-between gap-4 rounded-xl border border-dashed border-outline-variant/80 bg-surface-bright p-5 transition-colors hover:border-primary/40"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${mod.accentClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-title-lg text-on-surface">{mod.title}</h3>
                      <Badge variant={mod.badge.startsWith('AI') ? 'secondary' : 'outline'}>
                        {mod.badge}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-body-md text-on-surface-variant">{mod.description}</p>
                  </div>
                </div>
                <p className="text-label-sm text-outline">
                  Chưa có dữ liệu hiển thị — sẽ kích hoạt khi mở khóa phân hệ này.
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </DashboardLayout>
  );
}
