<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project convention

**Đọc `docs/convention.md` trước khi đọc, viết hoặc sửa bất kỳ code nào.** Mọi code trong frontend phải theo quy ước trong file đó (cấu trúc Bulletproof React, luật import, API layer với React Query). Chạy `npm run lint` và `npm run build` trước khi báo xong việc.

**Mọi bảng danh sách phải kéo đổi được độ rộng cột và sort được ở mọi cột có dữ liệu** (sort phía backend, trên toàn bộ dữ liệu), giống bảng Participants. Cách làm nằm ở `docs/convention.md` mục 11 "Bảng dữ liệu". Backend chưa có `sortBy` cho cột đó thì thêm vào backend trong cùng lần sửa, không bỏ sort ở frontend.

**Mỗi lần thiết kế hoặc sửa UI phải kiểm tra scaling.** Màn hình laptop nhỏ nhất cần hỗ trợ là **1200×900**, cộng thêm màn rộng 1920×1080. Ở cả hai cỡ: không cuộn ngang cả trang, không chữ bị cắt hoặc chồng, bảng thấy đủ cột, dialog và dropdown không tràn khỏi màn hình. Cách làm và các luật về rem/rộng cột nằm ở `docs/convention.md` mục 11 "Scaling". Khi báo xong việc, nói rõ đã kiểm tra ở cỡ nào.

**Dùng lại component có sẵn, không tạo component mới khi đã có cái dùng được.** Trạng thái trống (ô chưa có ảnh, danh sách rỗng...) dùng `Empty`; nút dùng `Button`; ô nhập dùng `Input`/`Textarea`/`Field`. Không tự viết markup thay cho chúng (vd. một `<label>` nét đứt tự vẽ thay cho `Empty`).

**Có component mới hoặc thiết kế mới thì phải đưa vào trang UI Kit (`/ui-kit`) trong cùng lần sửa.** Áp dụng cả khi thêm variant hoặc prop đổi giao diện của component dùng chung (vd. `SegmentedControl` có thêm `size`). Thêm demo vào `src/app/(dev)/ui-kit/_components/` và đăng ký vào `ENTRIES` trong `ui-showcase.tsx`, theo `docs/convention.md` mục "Đưa vào UI Kit". Khi báo xong việc, nói rõ đã thêm mục nào vào UI Kit.

**Màn chiếu (`/display`) là ngoại lệ có chủ đích**: sân khấu 1920×1080 cố định, font và màu của thiết kế sự kiện. **Mọi thứ vẽ và chuyển động trên màn chiếu dùng three.js** (engine ở `features/draws/components/display/engine/`), không dùng CSS animation, DOM, SVG hay thư viện animation khác. Đọc `docs/convention.md` mục 15 trước khi sửa nó.
