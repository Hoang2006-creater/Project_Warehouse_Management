# Sổ Quầy — Smart Inventory Management

Hệ thống quản lý bán hàng, quản lý kho, tích hợp thanh toán QR ngân hàng (SePay) và phân tích kinh doanh bằng AI dành cho hộ kinh doanh nhỏ lẻ.

> **Phạm vi hiện tại (Giai đoạn 1):** Base Project (Monorepo), Database MySQL 8 + Flyway, Backend Authentication (JWT + HttpOnly Refresh Token Rotation), Frontend ReactJS + JavaScript (JSX) theo thiết kế Google Stitch, Protected/Guest Routing, Dashboard tạm thời (Empty State) và Docker Compose.

---

## 1. Công nghệ sử dụng

- **Backend:** Java 21, Spring Boot 3.4.3, Gradle Wrapper 8.10.2, Spring Security, Spring Data JPA, Hibernate (`ddl-auto=validate`), MySQL 8, Flyway, JJWT, BCrypt, Jakarta Bean Validation, Lombok, MapStruct, Springdoc OpenAPI (Swagger), JUnit 5, Mockito.
- **Frontend:** ReactJS 18, JavaScript ES6+ (JSX), Vite 6, Tailwind CSS 3, Shadcn UI (JavaScript / Radix UI), React Router 7, Zustand, Axios, TanStack Query, React Hook Form, Zod, Lucide React, Sonner Toast, ESLint, Prettier, Vitest, React Testing Library.
- **DevOps:** Docker (multi-stage build), Docker Compose, Nginx reverse proxy, Environment Variables.

---

## 2. Kiến trúc hệ thống

- **Backend:** Modular Monolith kết hợp Layered Architecture theo từng module nghiệp vụ (`com.soquay.modules.auth`, `com.soquay.modules.user`).
- **Frontend:** Feature-based Architecture (`src/features/auth`, `src/features/dashboard`, `src/components/ui`, `src/services/axiosClient.js`).
- Xem chi tiết tại:
  - [Kiến trúc hệ thống](docs/architecture.md)
  - [Sơ đồ ERD Database](docs/database/erd.md)
  - [Tài liệu API Authentication](docs/api/authentication.md)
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
│   │   ├── application-prod.yml
│   │   └── db/migration/V1__create_auth_tables.sql
│   └── Dockerfile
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
├── docs/
│   ├── api/authentication.md
│   ├── database/erd.md
│   ├── design/design-system.md
│   └── architecture.md
├── docker-compose.yml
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

## 5. Hướng dẫn chạy dự án trên Windows

### Cách A: Chạy toàn bộ bằng Docker Compose (Khuyến nghị)

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Sau khi 3 container (`soquay-mysql`, `soquay-backend`, `soquay-frontend`) đều ở trạng thái `healthy`/`running`:
- **Frontend (Docker/Nginx):** http://localhost:3002
- **Backend API:** http://localhost:8084
- **Swagger UI:** http://localhost:8084/swagger-ui.html
- **MySQL 8:** `localhost:3309` (database `so_quay`)

Dừng hệ thống:
```powershell
docker compose down
```

---

### Cách B: Chạy phát triển cục bộ (MySQL Docker + Backend + Frontend Vite)

#### 1. Khởi chạy MySQL 8
```powershell
docker compose up -d mysql
```

#### 2. Chạy Backend bằng IntelliJ IDEA
1. Mở thư mục `backend/` trong IntelliJ IDEA (Gradle project).
2. Chọn Project SDK là **Java 21** (ví dụ `ms-21.0.12.1`).
3. Trong **Run/Debug Configurations** của `SoQuayApplication`:
   - Đặt Active profile: `dev` (`-Dspring.profiles.active=dev`).
   - Thiết lập các biến môi trường `MYSQL_PORT=3309`, `MYSQL_DATABASE=so_quay`, `MYSQL_USER`, `MYSQL_PASSWORD`, `JWT_SECRET` khớp với `.env`.
4. Nhấn **Run** — Flyway tự động chạy migration `V1__create_auth_tables.sql` và mở cổng `8084`.

#### 3. Chạy Backend bằng Gradle Wrapper (Windows PowerShell)
```powershell
cd backend
$env:JAVA_HOME = "C:\Users\ADMIN\.jdks\ms-21.0.12.1"   # Cập nhật đúng đường dẫn JDK 21 của máy bạn
$env:MYSQL_USER = "soquay_user"
$env:MYSQL_PASSWORD = "<mật-khẩu-trong-.env>"
.\gradlew.bat bootRun
```

#### 4. Chạy Frontend bằng npm (Vite Dev Server — cổng 5173)
```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```
Truy cập http://localhost:5173 (Vite tự động proxy `/api` tới `http://localhost:8084`).

---

## 6. Truy cập Swagger & Danh sách API Authentication

- **Swagger UI:** http://localhost:8084/swagger-ui.html
- **OpenAPI JSON:** http://localhost:8084/v3/api-docs

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Đăng ký tài khoản mới (mặc định role `OWNER`) |
| `POST` | `/api/v1/auth/login` | Đăng nhập, trả JWT Access Token + đặt HttpOnly Refresh Cookie |
| `POST` | `/api/v1/auth/refresh` | Làm mới Access Token & xoay vòng Refresh Token (Rotation) |
| `POST` | `/api/v1/auth/logout` | Thu hồi Refresh Token và xóa Cookie |
| `GET` | `/api/v1/auth/me` | Lấy thông tin tài khoản hiện tại (yêu cầu Bearer Token) |

---

## 7. Chạy kiểm thử (Testing) & Build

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
