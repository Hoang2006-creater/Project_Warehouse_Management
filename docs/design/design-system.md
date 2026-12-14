# Design System — Sổ Quầy (Tham chiếu Google Stitch)

Nguồn thiết kế chính: **Google Stitch Project `Sổ Quầy - Smart Inventory Management`** (`Project ID: 6586243513137263819`).

## Các màn hình đối chiếu Giai đoạn 1
| Màn hình | Screen ID | Kích thước thiết kế |
| :--- | :--- | :--- |
| NH1-01 - Đăng nhập (Desktop) | `8acf023c58f44ba2aacae341650531d5` | `2560x2048` |
| M01 - Đăng nhập (Mobile) | `756d3b3f62d04ebda050d87876a82359` | `780x1768` |
| NH1-02 - Đăng ký (Desktop) | `0e0ab8dc8f414d0f88063b092a691b0e` | `2560x2048` |
| M02 - Đăng ký (Mobile) | `718649eef7af45c69ff529af1836c32b` | `780x1894` |
| 01 - Dashboard Desktop | `b36b3422edf54e53a6e9c43a158a669b` | `2560x3104` |
| 02 - Dashboard Mobile | `897fbec7fd9e4e648b346e839144de98` | `780x4766` |

## Hệ màu (Color Tokens)
- **Thương hiệu (Brand):**
  - Primary Brand Emerald: `#059669` · Stitch Primary: `#006948` · Primary Container: `#00855d` · Primary Fixed: `#85f8c4`
  - Secondary Brand Violet (AI Insights): `#7C3AED` · Stitch Secondary: `#712ae2` · Secondary Fixed: `#eaddff`
  - Tertiary Brand Blue: `#2563EB` · Stitch Tertiary: `#0051d5` · Tertiary Fixed: `#dbe1ff`
- **Bề mặt (Surface):**
  - Background / Surface: `#f9f9ff`
  - Surface Container Lowest (Card): `#ffffff`
  - Surface Container Low (Right panel / muted): `#f1f3ff`
  - Surface Container: `#e9edff`
- **Chữ & Viền:**
  - On Surface / Text Primary: `#141b2c`
  - On Surface Variant: `#3d4a42`
  - Outline: `#6d7a72`
  - Outline Variant (Border): `#bccac0`
  - Error: `#ba1a1a` · Error Container: `#ffdad6`

## Typography
- Font chính: **`Be Vietnam Pro`** (weights `400`, `500`, `600`, `700`), hỗ trợ đầy đủ dấu tiếng Việt, bật `tabular-nums` cho số liệu/điện thoại/ngày giờ.
- Scale:
  - `display-lg`: `36px / 44px`, `700`, `-0.02em`
  - `display-lg-mobile`: `28px / 36px`, `700`, `-0.02em`
  - `headline-lg`: `24px / 32px`, `600`, `-0.015em`
  - `headline-lg-mobile`: `20px / 28px`, `600`, `-0.01em`
  - `headline-md`: `18px / 26px`, `600`
  - `title-md`: `14px / 20px`, `600`
  - `body-md`: `14px / 20px`, `400`
  - `label-md`: `13px / 18px`, `500`
  - `label-sm`: `12px / 16px`, `500`

## Layout & Responsive Breakpoints
- **Desktop (`>= 1024px`)**: Split-screen Auth (`45%` branding / `55%` form cho Login; `44%` / `56%` cho Register); Dashboard có Fixed Left Sidebar (`240px`, thu gọn `72px`) + Sticky Header (`72px`).
- **Tablet & Mobile (`< 1024px`)**: Login sử dụng curved emerald top header (`rounded-b-[28px]`) + card chồng lấn (`-mt-8`); Register dùng sticky top bar + badge "Miễn phí dùng thử"; Dashboard chuyển sang top bar (`60px`) + slide-over drawer + Sticky Bottom Navigation (`5` mục với nút FAB bán hàng ở giữa).
