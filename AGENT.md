# Lucky Draw

Hai app, chạy cùng nhau:

- `backend/`: NestJS + TypeORM + PostgreSQL. Quyết định mọi lần bốc (ai trúng, thứ tự lật), lưu lại, và đẩy live state qua SSE (`GET /api/v1/draws/events`).
- `frontend/`: Next.js (App Router) SPA. Hai màn hình:
  - `/control`: YEP Control, control panel trên laptop người điều khiển. Home (Section → Scene → Action, khung Đang chiếu), Người tham gia, Cài đặt chung; khu bốc thăm `/control/draw` (Điều khiển, Người tham gia, Kết quả theo bảng, Cài đặt bốc thăm).
  - `/display`: màn chiếu toàn màn hình, mở trên máy chiếu rồi bấm F11: các scene của show (nền, logo, hộp quà, giải đầu tiên) rồi bảng bốc thăm. Mọi thứ vẽ và chuyển động trên màn chiếu dùng **three.js** (sân khấu 1920×1080).

Hai màn hình không nói chuyện trực tiếp với nhau. Control gửi lệnh tới backend, rồi backend đẩy live state mới tới mọi màn hình đang mở.

## Convention

Hai app chép convention của `C:\Coding\Office-Supply` (backend và frontend). Đọc file convention của app trước khi sửa code:

- backend: `backend/AGENTS.md`, `backend/libs/docs/syntax-style.md`, `backend/libs/docs/project-overview.md` (luật nghiệp vụ).
- frontend: `frontend/AGENTS.md`, `frontend/docs/convention.md`. Mục 15 ghi những chỗ app này khác Office Supply.

Trước khi báo xong việc:

- backend: chạy `npm run lint`, `npm run build`, `npx jest`.
- frontend: chạy `npm run lint`, `npm run build`, và kiểm tra UI ở 1200×900 và 1920×1080.

## Chạy

```bash
# backend (cổng 3000)
cd backend && cp .env.example .env    # điền DB_*
npm install && npm run migration:run && npm run start:dev

# frontend (cổng 3001, rewrite /api sang backend)
cd frontend && cp .env.example .env.local
npm install && npm run start:dev
```

Chỉ chạy **một** process backend, vì timer của phím bắn và luồng SSE nằm trong bộ nhớ. App chưa có đăng nhập, nên chỉ chạy trong mạng nội bộ.
