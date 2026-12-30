# Sổ Quầy — Smart Inventory Management

Hệ thống quản lý bán hàng, quản lý kho, tích hợp thanh toán QR ngân hàng (SePay) và phân tích kinh doanh bằng AI dành cho hộ kinh doanh nhỏ lẻ.

> **Phạm vi hiện tại (T01 – T08):** Monorepo tách riêng `backend/`, `frontend/`, `database/`, Authentication (Email/Password + Google OAuth 2.0 + JWT + Refresh Token Rotation), thiết lập cửa hàng 3 bước, quản lý danh mục & sản phẩm bảng giá, nguyên liệu, nhập kho & giá vốn bình quân (`BigDecimal`), **công thức định lượng & xuất kho (T05)**, **QR chung VietQR & giao dịch giả lập (T06)**, **tìm tổ hợp khớp số tiền & xác nhận trừ kho (T07)**, và **bán hàng tại quầy POS, giỏ hàng, đơn hàng lưu snapshot giá bán/giá vốn (T08)** theo thiết kế Google Stitch.

---

## 1. Công nghệ sử dụng

- **Backend:** Java 21, Spring Boot 3.4.3, Gradle Wrapper 8.10.2, Spring Security, Spring Data JPA, Hibernate (`ddl-auto=validate`), MySQL 8, Flyway, JJWT, BCrypt, Jakarta Bean Validation, Lombok, MapStruct, Springdoc OpenAPI (Swagger), JUnit 5, Mockito.
- **Database:** MySQL 8.0 (`utf8mb4_unicode_ci`), Flyway Migrations tập trung tại `database/migrations/`.
- **Frontend:** ReactJS 18, JavaScript ES6+ (JSX), Vite 6, Tailwind CSS 3, Shadcn UI (JavaScript / Radix UI), React Router 7, Zustand, Axios, TanStack Query, React Hook Form, Zod, Lucide React, Sonner Toast, ESLint, Prettier, Vitest, React Testing Library.
- **DevOps:** Docker (multi-stage build), Docker Compose, Nginx reverse proxy, Environment Variables.

---

## 2. Kiến trúc hệ thống

- **Backend:** Modular Monolith kết hợp Layered Architecture theo từng module nghiệp vụ (`auth`, `user`, `store`, `businesstype`, `unit`, `category`, `product`, `ingredient`, `inventory`, `stockreceipt`, `inventorymovement`).
- **Database:** Tách thành thư mục độc lập `database/` ngang hàng với `backend/` và `frontend/`. Gradle `processResources` tự động đóng gói `../database/migrations/` vào `classpath:db/migration` trong file JAR.
- **Frontend:** Feature-based Architecture (`src/features/auth`, `src/features/onboarding`, `src/features/products`, `src/features/ingredients`, `src/features/inventory`, `src/features/dashboard`, `src/components/ui`, `src/services/axiosClient.js`).
- Xem chi tiết tại:
  - [Kiến trúc hệ thống](docs/architecture.md)
  - [Hướng dẫn Database & Flyway](database/README.md)
  - [Sơ đồ ERD Database](database/diagrams/erd.md)
  - [Tài liệu API Authentication](docs/api/authentication.md)
  - [Tài liệu API Stores & Business Types](docs/api/stores.md)
  - [Tài liệu API Onboarding](docs/api/onboarding.md)
  - [Tài liệu API Categories](docs/api/categories.md)
  - [Tài liệu API Products & Units](docs/api/products.md)
  - [Tài liệu API Ingredients](docs/api/ingredients.md)
  - [Tài liệu API Inventory & Movements](docs/api/inventory.md)
  - [Tài liệu API Stock Receipts](docs/api/stock-receipts.md)
  - [Nghiệp vụ Giá vốn Bình quân & Quy đổi Đơn vị](docs/business/average-cost.md)
  - [Design System (Google Stitch)](docs/design/design-system.md)

---

## 3. Cấu trúc thư mục

```text
.
├── backend/                     # Spring Boot 3 + Java 21 + Gradle Wrapper
│   ├── src/main/java/com/soquay/
│   │   ├── config/
│   │   ├── security/
│   │   ├── common/
│   │   └── modules/
│   │       ├── auth/
│   │       └── user/
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   ├── application-dev.yml
│   │   └── application-prod.yml
│   ├── build.gradle             # processResources đóng gói ../database/migrations -> classpath:db/migration
│   └── Dockerfile               # Build từ root context để truy cập database/migrations/
├── frontend/                    # ReactJS + JavaScript (JSX) + Vite + Tailwind + Stitch UI
│   ├── src/
│   │   ├── components/          # ui/, common/, layout/
│   │   ├── features/            # auth/, dashboard/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── routes/
│   │   ├── services/            # axiosClient.js
│   │   ├── store/
│   │   ├── styles/
│   │   └── utils/               # constants.js, errorUtils.js, formatters.js
│   ├── jsconfig.json
│   ├── components.json          # Shadcn UI (tsx: false)
│   ├── nginx.conf
│   └── Dockerfile
├── database/                    # Quản lý tập trung Database MySQL 8 & Flyway
│   ├── migrations/              # Flyway SQL migrations (V1__create_auth_tables.sql, ...)
│   ├── seeds/                   # Dữ liệu mẫu phát triển (chạy thủ công)
│   ├── queries/                 # Câu truy vấn SQL kiểm tra & bảo trì
│   ├── diagrams/                # Sơ đồ ERD (erd.md)
│   ├── backups/                 # Sao lưu cục bộ (được .gitignore, giữ thư mục bằng .gitkeep)
│   └── README.md
├── docs/
│   ├── api/authentication.md
│   ├── design/design-system.md
│   └── architecture.md
├── docker-compose.yml
├── .env                         # Cấu hình cục bộ (được .gitignore, không commit)
├── .env.example
├── .dockerignore
├── .gitignore
└── README.md
```

---

## 4. Cấu hình biến môi trường (`.env`)

Sao chép file mẫu `.env.example` thành `.env` ở thư mục gốc và cập nhật giá trị phù hợp:

```powershell
Copy-Item .env.example .env
```

> **Lưu ý bảo mật:**
> - **Không commit** file `.env` lên Git.
> - `JWT_SECRET` phải có độ dài tối thiểu 32 byte (khuyến nghị >= 64 ký tự ngẫu nhiên), tuyệt đối không dùng chuỗi mẫu trên production.
> - Không đưa `JWT_SECRET` hoặc bất kỳ secret nào vào Frontend.
> - Trên môi trường HTTPS production, đặt `COOKIE_SECURE=true`.

---    

## 5. Hướng dẫn chạy toàn bộ dự án bằng Docker Compose (Khuyến nghị)

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Sau khi 3 container (`soquay-mysql`, `soquay-backend`, `soquay-frontend`) đều ở trạng thái `healthy`:
- **Frontend (Docker/Nginx):** http://localhost:3002
- **Backend API:** http://localhost:8084
- **Swagger UI:** http://localhost:8084/swagger-ui.html
- **MySQL 8:** `localhost:3309` (database `so_quay`, persistent volume `soquay_mysql_data`)

Dừng hệ thống (giữ nguyên dữ liệu MySQL):
```powershell
docker compose down
```

> **An toàn dữ liệu:** Không chạy `docker compose down -v` vì sẽ xóa volume `soquay_mysql_data`.

---

## 6. Hướng dẫn chạy Database độc lập & Kết nối MySQL Workbench

### Chạy riêng MySQL 8
```powershell
docker compose up -d mysql
docker compose ps mysql
```

### Kết nối MySQL Workbench
- **Hostname:** `127.0.0.1`
- **Port:** `3309` (hoặc giá trị `MYSQL_PORT` trong `.env`)
- **Username:** `soquay_user` (theo `MYSQL_USER` trong `.env`)
- **Password:** giá trị `MYSQL_PASSWORD` trong `.env`
- **Default Schema:** `so_quay` (theo `MYSQL_DATABASE` trong `.env`)

### Tạo migration mới
1. Thêm file mới vào `database/migrations/` theo chuẩn `V<version>__<mo_ta>.sql` (ví dụ `V2__create_stores_tables.sql`).
2. Không chỉnh sửa các file migration đã áp dụng để giữ nguyên Flyway checksum.
3. Không mount `database/migrations/` vào `docker-entrypoint-initdb.d` — Flyway đảm nhiệm duy nhất việc chạy migration khi Backend khởi động.

### Thêm dữ liệu mẫu
- Sử dụng thư mục `database/seeds/` (ví dụ `database/seeds/dev_sample_users.sql`) để chạy thủ công trên môi trường phát triển.
- Không ghi thông tin đăng nhập thật vào SQL; ưu tiên tạo tài khoản dev qua `POST /api/v1/auth/register`.
- Xem hướng dẫn chi tiết tại [database/README.md](database/README.md).

---

## 7. Hướng dẫn chạy Backend & Frontend cục bộ (Local Dev)

### 1. Khởi chạy MySQL 8
```powershell
docker compose up -d mysql
```

### 2. Chạy Backend bằng IntelliJ IDEA
1. Mở thư mục `backend/` trong IntelliJ IDEA (Gradle project, giữ cài đặt mặc định *Build and run using: Gradle*).
2. Chọn Project SDK là **Java 21**.
3. Trong **Run/Debug Configurations** của `SoQuayApplication`:
   - Đặt Active profile: `dev` (`-Dspring.profiles.active=dev`).
   - Thiết lập các biến môi trường `MYSQL_PORT=3309`, `MYSQL_DATABASE=so_quay`, `MYSQL_USER`, `MYSQL_PASSWORD`, `JWT_SECRET` khớp với `.env`.
4. Nhấn **Run** — Gradle `processResources` tự động đóng gói `../database/migrations/` vào `classpath:db/migration`, Flyway kiểm tra/chạy migration và mở cổng `8084`.

### 3. Chạy Backend bằng Gradle Wrapper (Windows PowerShell)
```powershell
cd backend
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot"   # Cập nhật đúng đường dẫn JDK 21 của máy bạn
$env:MYSQL_USER = "soquay_user"
$env:MYSQL_PASSWORD = "<mật-khẩu-trong-.env>"
.\gradlew.bat bootRun
```

### 4. Chạy Frontend bằng npm (Vite Dev Server — cổng 5173)
```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```
Truy cập http://localhost:5173 (Vite tự động proxy `/api` tới `http://localhost:8084`).

---

## 8. Truy cập Swagger & Danh sách API Authentication

- **Swagger UI:** http://localhost:8084/swagger-ui.html
- **OpenAPI JSON:** http://localhost:8084/v3/api-docs

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register`, `/login`, `/google`, `/google/link`, `/refresh`, `/logout` | Xác thực Email/Mật khẩu & Google Identity Services |
| `GET` | `/api/v1/business-types`, `/{id}/suggested-categories`, `/api/v1/units` | Danh sách 11 loại hình kinh doanh, gợi ý danh mục & 20 đơn vị tính |
| `GET/PUT/POST` | `/api/v1/onboarding/*`, `/api/v1/stores/*` | Thiết lập cửa hàng 3 bước (Onboarding) & thông tin cửa hàng |
| `GET/POST/PUT/PATCH/DELETE` | `/api/v1/categories/*` | Quản lý danh mục sản phẩm theo cửa hàng (soft delete) |
| `GET/POST/PUT/PATCH/DELETE` | `/api/v1/products/*`, `/api/v1/products/by-price` | Quản lý sản phẩm, bảng giá bán, tìm theo giá & phân trang |
| `GET/POST/PUT/PATCH/DELETE` | `/api/v1/ingredients/*` | Quản lý nguyên liệu, mã tự sinh `NL000001`, ngưỡng tồn tối thiểu |
| `GET` | `/api/v1/inventory/*`, `/summary`, `/low-stock` | Tổng quan tồn kho, KPI tổng giá trị tồn & cảnh báo sắp hết/hết hàng |
| `GET/POST/PUT` | `/api/v1/stock-receipts/*`, `/{id}/confirm`, `/{id}/cancel` | Tạo/sửa phiếu nhập kho (`PNyyyyMMdd0001`), xác nhận cộng kho & tính giá vốn bình quân |
| `GET` | `/api/v1/inventory-movements/*`, `/api/v1/inventory/{id}/movements` | Sổ cái lịch sử biến động tồn kho bất biến (audit trail) |
| `GET/PUT/DELETE` | `/api/v1/recipes`, `/api/v1/recipes/product/{productId}` | Thiết lập công thức & định lượng nguyên liệu (T05) |
| `GET/POST` | `/api/v1/stock-issues/*`, `/{id}/confirm`, `/{id}/cancel` | Phiếu xuất kho thủ công / hao hụt / nội bộ (`PX...`) (T05) |
| `GET/PUT/POST` | `/api/v1/payments/qr-config`, `/transactions/simulate`, `/{id}/suggestions`, `/{id}/confirm` | Cấu hình QR chung, giao dịch giả lập, tìm tổ hợp & xác nhận trừ kho (T06–T07) |
| `GET/POST` | `/api/v1/orders`, `/api/v1/orders/{id}`, `/api/v1/orders/summary` | POS bán hàng tại quầy, đơn hàng lưu snapshot giá bán/giá vốn & doanh thu (T08) |

---

## 9. Chạy kiểm thử (Testing) & Build

### Backend
```powershell
cd backend
.\gradlew.bat clean test bootJar
```

### Frontend
```powershell
cd frontend
npm.cmd ci
npm.cmd run lint
npm.cmd run test
npm.cmd run build
```
