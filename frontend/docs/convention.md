# Frontend Convention

Quy ước code cho frontend Lucky Draw (chép từ frontend Office Supply, chỉnh cho app này; các chỗ app này khác đi được ghi ở **mục 15**). Đọc file này trước khi thêm hoặc sửa code.

- Kiểu app: **SPA trên Next.js App Router**. Mọi dữ liệu đến từ backend NestJS (`../backend`) qua HTTP, Next.js không truy cập DB.
- Cấu trúc thư mục: theo **[Bulletproof React](https://github.com/alan2207/bulletproof-react)**, gom code theo feature.
- Data: **TanStack Query** ở client, mỗi feature có một query key factory.
- Các luật có ghi **[lint]** được ESLint kiểm tra (`npm run lint`), vi phạm thì lint báo lỗi.

---

## 0. Components first

**Ưu tiên dùng component UI có sẵn, không tạo mới.** Trước khi viết bất kỳ markup nào, dùng primitive trong `src/components/ui/` (shadcn) và component dùng chung đã có (`SearchBar`, `FilterBar`, `Card`, `Badge`, `Collapsible`, `Dialog`, `Field`...). Chỉ tạo component mới khi không có cái nào dùng được, kể cả sau khi thử thêm prop hay variant vào cái cũ.

**Viết component trước, rồi mới viết page.** Một màn hình mới luôn đi theo thứ tự dưới đây, xong bước trước mới được sang bước sau.

1. **Liệt kê** các mảnh UI màn hình cần (header trang, thẻ số liệu, bảng, form, avatar...).
2. **Tìm cái đã có** trước khi viết mới:
   - primitive trong `src/components/ui/`,
   - component dùng chung trong `src/components/layouts/`, `src/components/data-display/`, `src/components/forms/`, `src/components/brand/`,
   - component của feature trong `src/features/<feature>/components/`.
   Gần đúng thì **mở rộng** (thêm prop, variant), không copy ra một bản thứ hai.
3. **Thiếu primitive** (button, avatar, dropdown, dialog...) thì cài từ shadcn: `npx shadcn@latest add <name>`. Không tự viết primitive khi shadcn đã có. shadcn/ui là bộ component chính của app.
4. **Thiếu component dùng chung** (ghép từ primitive, không biết gì về nghiệp vụ, chỉ nhận props) thì viết vào `src/components/` trước:
   - khung trang, top bar → `components/layouts/`
   - ô và phím của control panel (ConsoleGrid, ConsoleCell, ConsoleKey) → `components/console/`
   - hiển thị dữ liệu: stat card, user avatar, description list → `components/data-display/`
   - nhập liệu, lọc dữ liệu: search bar, filter select, filter bar → `components/forms/`
5. **Component của feature** (gọi hook API, biết nghiệp vụ) viết vào `src/features/<feature>/components/`, ghép từ bước 3 và 4.
6. **Cuối cùng mới tới `page.tsx`**: chỉ ghép component đã có. Page không chứa markup tự chế ngoài vài thẻ bọc layout (`div` + `flex`/`gap`).

7. **Đưa vào UI Kit.** Mọi component trong `src/components/` (`ui/`, `layouts/`, `data-display/`, `forms/`, `brand/`) đều phải có mục trong trang `/ui-kit` (dev only): thêm demo vào `src/app/(dev)/ui-kit/_components/` (`ui-demos.tsx` cho `ui/`, `shared-demos.tsx` cho phần còn lại) rồi đăng ký vào mảng `ENTRIES` trong `ui-showcase.tsx`: chọn `section` (Actions, Inputs, Feedback, Overlays, Navigation, Content, Tables, Layouts) và ghi file vào `files`. Trang hiển thị cả section một lượt, không phải mỗi component một trang. Thêm, đổi tên hoặc xoá component thì cập nhật UI Kit trong cùng lần sửa. Component của feature (`features/<feature>/components/`) không đưa vào.

Dấu hiệu làm sai: một `page.tsx` hay component feature có `className` dài dựng lại card, badge, header; hai chỗ có cùng một khối JSX 5+ dòng; tự viết `<button>`/`<img>` avatar thay vì dùng primitive. Gặp thì tách ra component dùng chung.

---

## 1. Cấu trúc thư mục

```
src/
├── app/                        # CHỈ routing: page, layout, loading, error
│   ├── (control)/              # control panel (ControlShell, live stream mở một lần ở top bar)
│   │   ├── layout.tsx
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── _components/        # khung và header trang, chỉ nhóm route này dùng
│   │   └── control/            # /control (Home), /control/participants, /control/settings; /control/draw (+ /participants, /results, /settings: khu bốc thăm)
│   ├── display/page.tsx        # /display: màn chiếu toàn màn hình, không có khung app
│   ├── (dev)/ui-kit/           # /ui-kit, chỉ ở dev
│   ├── layout.tsx              # root layout, gắn <Providers>
│   ├── providers.tsx           # QueryClientProvider
│   └── globals.css
│
├── features/                   # mỗi domain nghiệp vụ là một thư mục
│   └── <feature>/
│       ├── api/                # gọi backend + query key + query/mutation hook
│       ├── components/         # UI của feature
│       ├── hooks/              # hook riêng của feature, không gọi API (tuỳ chọn)
│       ├── utils/              # hàm thuần của feature (tuỳ chọn)
│       └── types.ts            # type mirror DTO backend của feature
│
├── components/                 # UI dùng chung, không biết gì về nghiệp vụ
│   ├── ui/                     # primitive shadcn/ui (button, input, table...)
│   ├── layouts/                # khung trang (control-shell, not-found-screen)
│   ├── console/                # ô và phím của control panel (console-panel, console-key)
│   ├── data-display/           # data-table, sortable-head, table-pagination, empty-value, result-count, hint, query-boundary, tier-swatch
│   ├── forms/                  # search-bar, filter-select, filter-bar, segmented-control, stepper, toggle-switch, language-switcher
│   └── brand/                  # logo, nhận diện thương hiệu
├── hooks/                      # hook generic (use-debounced-value, use-column-widths, use-hydrated)
├── lib/                        # tiện ích không phụ thuộc feature
│   ├── api-client.ts           # apiFetch: HTTP client duy nhất
│   ├── api-error.ts            # ApiError, ErrorCode, getErrorMessage
│   ├── event-stream.ts         # openEventStream: kết nối SSE duy nhất (EventSource)
│   ├── react-query.ts          # QueryClient config + MutationConfig
│   └── utils.ts                # cn()
├── config/                     # env.ts, paths.ts
└── types/                      # type dùng ở nhiều feature (Prize, DrawSettings, Paginated<T>)
```

Chỉ tạo thư mục con của feature (`hooks/`, `utils/`) khi có file thật để đặt vào. Không tạo thư mục rỗng "cho đủ bộ".

---

## 2. Luật import (chiều phụ thuộc)

```
shared (components, hooks, lib, config, types)  →  features  →  app
```

1. **[lint]** `features/A` **không** import từ `features/B`. Hai feature cần dùng chung thì:
   - ghép chúng ở tầng `app/` (page/layout import cả hai rồi truyền props), hoặc
   - đưa phần dùng chung xuống `components/`, `hooks/`, `lib/` hay `types/`.
2. **[lint]** `features/` không import từ `app/`.
3. **[lint]** Shared (`components/`, `hooks/`, `lib/`, `config/`, `types/`) không import từ `features/` hay `app/`.
   Ví dụ `ControlShell` không gọi `useLiveStream`. `app/(control)/_components/control-frame.tsx` ghép `LiveLink` của feature draws rồi truyền vào làm prop `actions`.
4. Luôn import bằng alias `@/...`. Import tương đối (`./`, `../`) chỉ dùng **trong cùng một feature** hoặc cùng một thư mục route.
5. **Không dùng barrel file** (`index.ts` re-export). Import thẳng file cần dùng:
   `import { ParticipantsList } from "@/features/participants/components/participants-list"`.
   Barrel file làm hỏng tree-shaking và dễ sinh import vòng.

---

## 3. `app/`: chỉ routing

- `page.tsx` phải mỏng: đọc params nếu cần, ghép component từ `features/`, đặt tiêu đề trang. Không fetch, không state, không logic nghiệp vụ.
- Mỗi route group có `loading.tsx` và `error.tsx`. `error.tsx` nhận `{ error, retry }` (Next 16).
- Code chỉ một route dùng (ví dụ `control-frame.tsx` của nhóm `(control)`) đặt trong `_components/` cạnh `page.tsx`. Hai route trở lên dùng thì chuyển vào `features/`.
- Link và redirect dùng `paths` trong `@/config/paths`, không hard-code chuỗi URL.
- Thêm route nào thì thêm vào `config/paths.ts` trước.

---

## 4. `features/<feature>/`

### Đặt tên feature
Đặt theo domain của backend, số nhiều, kebab-case: `draws`, `participants`, `prizes`, `settings`.

### `api/`: một file cho mỗi endpoint
Mỗi file chứa đủ ba thứ cho **một** endpoint:

1. hàm fetcher thuần (`getParticipants`), gọi `apiFetch`, có comment `// METHOD /api/v1/...`
2. `xxxQueryOptions` (với query) hoặc schema input (với mutation)
3. hook `useXxx`

```ts
// features/participants/api/get-participants.ts
// GET /api/v1/participants
export function getParticipants(params: ParticipantListParams) {
  return apiFetch<Paginated<Participant>>("/api/v1/participants", { params });
}

export const getParticipantsQueryOptions = (params: ParticipantListParams) =>
  queryOptions({
    queryKey: participantKeys.list(params),
    queryFn: () => getParticipants(params),
  });

export function useParticipants(params: ParticipantListParams) {
  return useQuery(getParticipantsQueryOptions(params));
}
```

Tên file theo hành động: `get-participants.ts`, `replace-participants.ts`, `get-prizes.ts`, `update-prize.ts`, `create-board.ts`, `stop-reroll.ts`.

### Query key factory: `api/<entity>-keys.ts`
Mỗi feature có **một** factory. Mọi `queryKey` đều lấy từ đây, không viết key dạng mảng trực tiếp trong code.

```ts
export const participantKeys = {
  all: ["participants"] as const,
  lists: () => [...participantKeys.all, "list"] as const,
  list: (params: ParticipantListParams) => [...participantKeys.lists(), params] as const,
  details: () => [...participantKeys.all, "detail"] as const,
  detail: (id: string) => [...participantKeys.details(), id] as const,
};
```

### Mutation
Hook mutation nhận `MutationConfig<typeof fn>` để chỗ gọi có thể truyền thêm `onSuccess`. Hook tự invalidate cache của nó, rồi mới gọi `onSuccess` của chỗ gọi:

```ts
// features/prizes/api/update-prize.ts
// PATCH /api/v1/prizes/:tier
export function updatePrize({ tier, data }: { tier: PrizeTier; data: UpdatePrizeInput }) {
  return apiFetch<Prize>(`/api/v1/prizes/${tier}`, { method: "PATCH", json: data });
}

export function useUpdatePrize(config: MutationConfig<typeof updatePrize> = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = config;
  return useMutation({
    ...rest,
    mutationFn: updatePrize,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: prizeKeys.all });
      onSuccess?.(...args);
    },
  });
}
```

### `components/`
- UI của feature. Lấy data qua hook trong `../api/`, không gọi `apiFetch` hay `fetch` trực tiếp.
- Ghép từ primitive trong `@/components/ui`. Thiếu primitive thì thêm bằng `npx shadcn@latest add <name>`, không tự viết lại button/input/dialog.

### `types.ts`
- Mirror **đúng** DTO của backend (tên field, nullable). Ghi tên DTO gốc trong comment, ví dụ `// ParticipantResponseDto`.
- Ngày tháng từ JSON là `string`, không phải `Date`.
- Enum backend viết thành union string (`"Building" | "Floor"`), không dùng TS `enum`.
- Type dùng ở từ hai feature trở lên (ví dụ `User`, `Paginated<T>`) chuyển sang `src/types/api.ts`.

---

## 5. Gọi backend

- **Chỉ** gọi qua `apiFetch` (`@/lib/api-client`). Không dùng `fetch` hay axios trong feature.
- `apiFetch` serialize `json` / `params` và chuyển lỗi thành `ApiError`. App không có đăng nhập (mục 7), nên không có token.
- Ngoại lệ duy nhất: luồng live `GET /api/v1/draws/events` là SSE, mở bằng `openEventStream` (`lib/event-stream.ts`, URL từ `apiUrl`) trong `features/draws/hooks/use-live-stream.ts`. Mỗi màn hình mở **một** luồng; dữ liệu đi vào cache của `useLiveState()` (chỉ nhận snapshot có `revision` mới hơn).
- Mọi request đi tới `/api/...` trên chính origin của frontend. `next.config.ts` rewrite sang `API_BASE_URL` (backend NestJS). Nhờ vậy không cần CORS; luồng SSE cũng đi qua rewrite này.
- Lệnh bốc thăm (`POST /draws/boards`, `/rerolls`...) trả về live state sau lệnh: hook dùng `useLiveCommand` (`features/draws/api/live-command.ts`) để đưa ngay vào cache rồi mới gọi `onSuccess` của caller.

---

## 6. Server vs Client

Đây là SPA, nên:

- **Không** dùng Server Actions, `"use server"`, hay truy cập DB từ Next.
- **Không** fetch dữ liệu nghiệp vụ trong Server Component.
- Component dùng hook, state, event hay API của browser phải có `"use client"` ở dòng đầu. Component chỉ hiển thị props thì không cần.
- `page.tsx` để là Server Component nếu được (chỉ ghép component). Chỉ thêm `"use client"` khi page thật sự cần hook.
- `useSearchParams()` phải nằm trong một `<Suspense>`, nếu không `next build` sẽ báo lỗi.
- App bật `cacheComponents`: khi rời một route, Next **giữ nguyên state** của nó (React `<Activity>`), không unmount. Dialog hoặc form cần reset khi quay lại trang thì phải tự reset.
- Kiểm tra instant navigation chỉ chạy cho segment có `export const instant = true` (`instantInsights.validationLevel: "manual-warning"` trong `next.config.ts`). Lý do: mọi màn hình render từ live state mà client tải, nên lần prerender trên server không bao giờ tới được dữ liệu.
- Đọc `node_modules/next/dist/docs/` khi dùng API của Next. Bản 16 khác nhiều so với tài liệu cũ.

---

## 7. Auth

- App **chưa có đăng nhập**: backend không có module auth, ai mở được control panel là điều khiển được. Chạy trong mạng nội bộ của sự kiện. Nếu cần đăng nhập, làm theo Office Supply (cookie refresh + access token trong memory + `RequireAuth` ở layout `(control)`), không tự chế cách khác.

---

## 8. Form và validation

- Schema validation dùng **zod**, đặt cùng file với mutation dùng nó (`updateSettingsInputSchema` trong `api/update-settings.ts`). Export cả type: `type UpdateSettingsInput = z.infer<typeof updateSettingsInputSchema>`.
- Schema mirror luật của DTO backend (`class-validator`). Validate ở client chỉ để báo lỗi nhanh, backend vẫn validate lại.
- Lỗi field từ backend (`errorCode` 8001 `DTO_VALIDATION_ERROR`) nằm trong `ApiError.errorDetails`.

---

## 9. Xử lý lỗi

- Hiện lỗi của query hoặc mutation bằng `getErrorMessage(error)` (`@/lib/api-error`). Không render `String(error)`.
- Cần xử lý riêng theo mã lỗi thì so `error.errorCode` với `ErrorCode`. Thiếu mã nào thì thêm vào `ErrorCode` trong `lib/api-error.ts`, giữ đúng số như `backend/libs/common/enums/errorCode.enum.ts`.
- Query không retry khi gặp lỗi 4xx (cấu hình trong `lib/react-query.ts`).
- Lỗi render được `error.tsx` của route group bắt.

---

## 10. Đặt tên

| Thứ | Quy ước | Ví dụ |
|---|---|---|
| File và thư mục | kebab-case | `participants-list.tsx`, `get-participants.ts` |
| Component | PascalCase, named export | `export function ParticipantsList()` |
| Hook | `useXxx` | `useParticipants`, `useDebouncedValue` |
| Query options | `getXxxQueryOptions` | `getParticipantsQueryOptions` |
| Key factory | `<entity>Keys` | `participantKeys` |
| Zod schema | `<action>InputSchema` | `updateSettingsInputSchema` |
| Hằng số | UPPER_SNAKE_CASE | `PAGE_SIZE` |

- Dùng named export ở mọi nơi. Riêng file route của Next (`page.tsx`, `layout.tsx`, `error.tsx`, `loading.tsx`) bắt buộc dùng `export default`.
- Dùng `type`, không dùng `interface`, trừ khi cần declaration merging.

---

## 11. UI

- Primitive lấy từ shadcn/ui (`components.json`, style `base-nova`, dựa trên `@base-ui/react`), nằm ở `src/components/ui/`. Có thể chỉnh, nhưng giữ chúng không biết gì về nghiệp vụ.
- Ghép class bằng `cn()` (`@/lib/utils`).
- Màu dùng token theme (`text-muted-foreground`, `bg-muted`, `text-destructive`), không hard-code mã hex.
  Màu trang trí (gradient, glow) viết thành class trong `globals.css`, không viết hex trong TSX.
- Nút hành động nguy hiểm hoặc nút bắn (Roll lại) dùng `variant="destructive"`: viền đỏ, nền đỏ nhạt, chữ trắng.
- Nhãn nút viết Title Case trong file message (`New Board`, `Try Again`); `Button` tự hiện thành chữ mono viết HOA.
- Cỡ chữ: chỉ dùng thang Tailwind (`text-xs`, `text-sm`, `text-base`, `text-lg`, `text-2xl`...). Không viết `text-[0.8125rem]` hay số lẻ khác. Bảng cỡ đang dùng và nơi dùng nằm ở UI Kit, mục Foundations → Type Scale; đổi cỡ của component thì cập nhật bảng đó.
- Font: chỉ dùng Lexend và JetBrains Mono (subset `latin` + `vietnamese`). `font-sans` (Lexend) cho mọi chữ: tiêu đề, nhãn, nút, tên người, giá trị (số dùng `tabular-nums`); `font-mono` (JetBrains Mono) chỉ cho mã (mã người tham gia, ô nhập danh sách). Nhãn nhỏ ở đầu card viết HOA `tracking-wider` (`ConsoleLabel`); tiêu đề, nút, ghi chú viết thường.
- Tiêu đề viết HOA tiếng Việt chồng dấu lên trên chữ hoa (Ể, Ắ): chữ có `truncate` phải có `leading-snug` trở lên, nếu không dấu bị cắt.

### Đồng đều
- **Nút chức năng và component cùng loại phải đồng đều**: cùng chiều cao, cùng bo góc, cùng kiểu, cùng khoảng cách. Người dùng nhìn một hàng phải thấy các control là một bộ.
- **Gần nhau thì cao bằng nhau:** control cùng loại hoặc đứng cạnh nhau (cùng một hàng, cùng một thanh, cùng header) phải cao bằng nhau, kể cả khi chúng là component khác nhau. Một nhóm có viền bọc nhiều nút (thanh công cụ, segmented control) tính cả viền và padding: nhóm cao `h-9` thì nút bên trong `h-8` với `p-0.5`, không để nhóm cao hơn nút đứng cạnh. Đặt control mới cạnh control có sẵn thì đo lại cả hàng trên trình duyệt.
- Control đứng chung một hàng (ô search, nút icon, filter, nút thêm) cao bằng nhau: **`h-9`** (`SearchBar`, `FilterSelect`, `FilterMenu`, `Button size="lg"` / `size="icon-lg"`), bo góc theo `--radius`, cách nhau `gap-1.5` đến `gap-3`. Không trộn `size="icon"` (h-8) với ô search h-9.
- **Màu nút theo vai trò, không theo chỗ đặt:**
  - **Accent (`default`, viền và chữ cyan trên nền cyan nhạt)**: hành động chính của khu vực, mỗi khu vực tối đa một nút. Gồm mọi nút thêm mới (Add User, Add Building, Add Room, kể cả khi chỉ có icon `+`), nút gọi hành động trong `Empty` (Upload Layout), nút xác nhận trong dialog (Create Room, Reset Password).
  - **Viền xám (`outline`)**: công cụ phụ và nút lùi lại: Filter, Sync from HR, Cancel, nút icon khác trên thanh công cụ.
  - **`destructive`**: xác nhận hành động nguy hiểm (xem trên).
  - **`ghost`**: nút icon trong dòng (bảng, cây).
  - Cùng một nút ở hai chỗ (ví dụ Add Room trên thanh tab và trong `Empty`) phải cùng màu.
- Nút icon trên thanh công cụ dùng `variant="outline"` `size="icon-lg"` (trừ nút thêm mới, `default` như trên); nút icon trong dòng (bảng, cây) dùng `variant="ghost"` `size="icon-xs"`. Mọi nút chỉ có icon có `aria-label` và tooltip ghi việc nó làm.
- Chữ hiện khi hover luôn là `Tooltip` của app, không dùng thuộc tính `title` của HTML (tooltip mặc định của trình duyệt). Một gợi ý luôn hiện thì bọc phần tử bằng `Hint` (`@/components/data-display/hint`); chữ bị cắt (`truncate`, `line-clamp`) thì dùng `TruncatedText`, nó chỉ hiện tooltip khi chữ đang bị cắt. Phần tử cần giữ `ref` của nó (ví dụ tay nắm kéo thả) thì đưa `ref` cho `TooltipTrigger`.
- Hover phải cho biết nút sẽ làm gì: nút thêm tô `bg-primary-subtle text-primary`, nút gỡ/deactivate tô `bg-destructive/10 text-destructive`, nút khôi phục tô `bg-success-subtle text-success`.
- Cùng một việc thì cùng một cách làm ở mọi trang (ví dụ filter của một danh sách là `FilterSelect` trên thanh filter, hoặc gom vào nút `FilterMenu` khi chỗ hẹp; không mỗi trang một kiểu). Cần kiểu mới thì sửa component dùng chung, không làm bản riêng trong feature.

### Active / Inactive
- **Trạng thái** (badge, dot, lựa chọn filter, cột Status) luôn là cặp **Active / Inactive**. Không dùng "Deactivated", "Disabled", "Archived" làm nhãn trạng thái.
- **Không dùng "deactivate", "deactivated", "activate", "activated"** ở bất cứ chữ nào người dùng thấy. Mọi chỗ nói bằng Active / Inactive:
  - Nút, mục menu: **Set Inactive** / **Set Active**. Đang lưu: "Saving...".
  - Tiêu đề dialog xác nhận: "Set Category Inactive", "Set User Inactive".
  - Toast: **loại + tên** rồi trạng thái mới, ví dụ "Category Chairs is now inactive.", "User An Nguyen is now active.", "Room Meeting 1 (B1-6F-R1) is now inactive.".
  - Lịch sử: "Set inactive as broken", "Set active". Lỗi: "This account is inactive.".
- Tên trong code (component `DeactivateUserDialog`, hook `useSetUserActive`, enum `Deactivated` ở backend) không phải chữ người dùng thấy, không bắt buộc đổi.

### Bảng dữ liệu (bắt buộc cho mọi bảng danh sách)
Mọi bảng liệt kê bản ghi từ một endpoint phân trang (participants, và các bảng sau này) phải giống nhau về cách dùng:

- **Kéo đổi độ rộng cột:** dùng `useColumnWidths(INITIAL_COLUMN_WIDTHS)`; đưa `containerRef` cho container của `Table`, vẽ `<colgroup>` từ `widths`, `Table` có `className="w-auto table-fixed ..."` và `style={{ width: tổng widths }}`. Mỗi cột (trừ ô tick và cột menu ⋯ cuối) có tay kéo: `onResizeStart={startResize(index)}`.
- **Sort ở mọi cột có dữ liệu:** tiêu đề cột dùng `SortableHead` (cột không sort được vì lý do chính đáng thì `ResizableHead`, kèm comment ghi lý do). Không để `TableHead` trần cho cột dữ liệu. Sort chạy **phía backend** trên toàn bộ dữ liệu (`sortBy` + `sortOrder` gửi lên API), không sort trang đang hiện. Thiếu `sortBy` ở API thì thêm vào backend trong cùng lần sửa.
- Bấm cột đang sort thì đảo chiều; cột mới bắt đầu tăng dần; đổi sort hoặc bộ lọc thì về trang 1 (xem `changeSort` trong `participants-list.tsx`).
- Tiêu đề sort luôn canh trái, nên giá trị trong cột cũng canh trái (kể cả số), không để tiêu đề trái mà số phải.
- Phân trang bằng `TablePagination` + `ResultCount`, trạng thái rỗng bằng `DataTableEmptyRow`, đang tải bằng hàng `Skeleton`.
- Kiểm tra ở 1200×900 (mục Scaling): không tiêu đề nào bị cắt, cột menu ⋯ không hiện "…".

### Bộ lọc và picker lấy lựa chọn từ backend
Áp dụng cho mọi `FilterSelect` (filter trên thanh filter, ô chọn trong dialog, picker) mà danh sách lựa chọn là dữ liệu trong DB. Danh sách cố định viết trong code (Status, Sort, Order) không thuộc mục này.

- **Tải đủ, rồi mới search.** Lựa chọn phải là **toàn bộ** bản ghi khớp điều kiện, lấy qua hook `useAll<Entity>()` (trong `api/`, gọi trang này đến trang khác với `limit` = trang lớn nhất backend cho, đến khi đủ `total`). Ô search của `FilterSelect` lọc trên danh sách đầy đủ đó.
  - **Cấm** lấy lựa chọn từ hook phân trang của bảng (`useParticipants({ page, limit })`...) hay từ một trang dữ liệu đang hiện: có 1200 người mà chỉ tải 50 thì search một tên sẽ báo "No results" dù có.
  - **Cấm** tự đặt `limit` nhỏ để "lấy đủ dùng" cho dropdown.
- **Luôn bật `searchable`** cho các select này, kể cả khi lúc viết mới có vài lựa chọn: dữ liệu sẽ nhiều lên, và người dùng tìm theo mã (`OS-001`, cost center, `B1-6F`) nhanh hơn cuộn.
- **Nhãn chứa mọi thứ người dùng sẽ gõ để tìm**, thường là `mã · tên` (`${category.code} · ${category.name}`). Search khớp trên nhãn (không phân biệt hoa thường, bỏ dấu tiếng Việt).
- Đang tải thì `disabled`; lỗi thì placeholder nói rõ (`"Categories could not be loaded"`), không để danh sách rỗng im lặng.
- Lựa chọn đang chọn mà không còn trong danh sách (ví dụ đã inactive) vẫn phải hiện: thêm nó vào đầu danh sách như `DepartmentPicker`.
- Khi nào bảng có quá nhiều bản ghi để tải hết (hàng chục nghìn), không tự cắt bớt: đổi sang search phía backend (gửi `search` lên API theo từng lần gõ), và ghi rõ lý do ở comment.

### Dropdown menu
- Menu 3 chấm của bảng không có đường kẻ. Chỉ dùng `DropdownMenuSeparator` khi menu dài, chia nhóm rõ ràng; khi đó đường kẻ phải nhìn thấy được trên nền trắng (primitive dùng `bg-foreground/20`, không đổi lại `bg-border`).
- Thứ tự và nhóm: mục thường (đổi ảnh, reset mật khẩu...) đứng trước; mục có tác động mạnh hoặc không hoàn tác dễ (Deactivate, Delete, kiểu `variant="destructive"`) đứng cuối. **Không dùng đường kẻ** ngăn cách trong menu 3 chấm của bảng (menu ngắn, đã có màu đỏ phân biệt).
- Mỗi mục có icon `lucide-react` ở đầu và nhãn Title Case. Mục `destructive` luôn dùng `variant="destructive"`.
- Rộng vừa chữ: `DropdownMenuContent className="w-max min-w-0"`, mỗi mục thêm `pr-5` (khoảng 20% đệm), không để menu rộng hơn chữ dài nhất bao nhiêu thì quá.
- Mục mở dialog: đặt dialog **ngoài** `DropdownMenu` (cùng cấp, điều khiển bằng state `open`), không lồng trong `DropdownMenuContent`.
- Mục mà người dùng không được phép dùng thì **ẩn**, không để mờ (ví dụ admin không thấy Deactivate/Reset Password của chính mình).

### Scaling (bắt buộc kiểm tra mỗi lần thiết kế)
- Cỡ màn hình cần hỗ trợ: **1200×900** (laptop, mốc nhỏ nhất) và **1920×1080**. Mọi màn mới hoặc sửa phải nhìn được ở cả hai cỡ trước khi báo xong.
- Chữ và component scale bằng **một chỗ duy nhất**: `font-size` của `html` trong `globals.css`, `clamp(14px, calc(10px + 0.32vw), 16px)`, tức 14px ở 1200 và 16px từ khoảng 1920. Mọi cỡ Tailwind (chữ, spacing, rộng, cao) đều là rem nên đi theo. Vì vậy: không viết kích thước bằng `px` cố định (trừ viền 1px, ring), không đặt `font-size` root riêng cho từng chỗ, không dùng `text-[...]` hay `w-[...px]`.
- **Control panel luôn vừa đúng một màn, trang không bao giờ cuộn.** `ControlShell` cao `h-dvh` với `overflow-hidden`: top bar `h-14`, dưới là `main` `flex-1 min-h-0`. Mỗi trang là một `ConsoleGrid` chia ô bằng `grid-cols-*`/`grid-rows-*` lấp hết phần còn lại; nội dung dài (bảng, danh sách) cuộn **bên trong ô** (`min-h-0 flex-1 overflow-auto`), không đẩy trang dài ra. Kiểm tra bằng `document.documentElement.scrollHeight <= innerHeight` ở cả hai cỡ.
- Thanh filter dùng `flex-wrap`, không đặt rộng cố định cộng lại quá khung.
- Bảng: tổng độ rộng cột ban đầu phải vừa khung ở 1200 (participants: 900px). `useColumnWidths` kéo dãn các cột cho đủ khung lúc mở; cột đầu ra phải đọc được, không để cuộn ngang ở 1200 trừ khi người dùng tự kéo rộng cột.
- Dialog, dropdown, popover: cao tối đa chừa lề trên dưới ở 900px (dùng `max-h-*` + `overflow-auto` cho danh sách dài).
- `DialogContent` là cột flex, cao tối đa bằng màn hình trừ lề, và tự cuộn cả dialog. Dialog nào đặt `overflow-hidden` để giữ header/footer cố định thì phần thân **bắt buộc** có `min-h-0 overflow-y-auto`, nếu không nội dung dài sẽ đẩy footer (các nút) ra khỏi màn hình mà không cuộn được. Không đặt `min-h-*` lớn hơn chiều cao màn hình cho dialog (dùng `min-h-[min(41rem,calc(100dvh-2rem))]`), vì `min-height` thắng `max-height`.
- Nút phụ trên thanh chật dưới `2xl` chỉ hiện icon, kèm `aria-label` và `Tooltip` mang tên nút (tooltip ẩn từ `2xl`, khi chữ đã hiện).
- **Bấm ra ngoài không đóng dialog.** Dialog chỉ đóng bằng nút của nó (Cancel, ✕) hoặc Esc, để một cú bấm nhầm không làm mất những gì đã nhập. Primitive `Dialog` (`components/ui/dialog.tsx`) đã đặt `disablePointerDismissal` mặc định là `true`; không tắt nó ở từng chỗ. Dropdown, popover, filter (không giữ dữ liệu nhập) vẫn đóng khi bấm ra ngoài.
- **Dialog có kích thước cố định, không phình theo nội dung.** Dialog nhiều nội dung (form nhập nhiều dòng, bảng như Add User) đặt rộng khoảng 60-70% màn hình và cao khoảng 60-70% (`h-[65vh] sm:max-w-[65vw]`, `flex flex-col`). Phần nội dung thay đổi (bảng, danh sách) nằm trong vùng `min-h-0 flex-1 overflow-auto`; thêm nhiều dòng thì vùng đó cuộn, dialog không to ra. Header và footer giữ nguyên, không cuộn. Dialog nhỏ chỉ có vài trường (xác nhận, form ngắn) dùng `sm:max-w-md` mặc định, cao theo nội dung.
- Cách kiểm tra: DevTools chế độ responsive đặt 1200×900, rồi 1920×1080. Nếu không đổi được cỡ cửa sổ, trong console trang đã đăng nhập chạy `const f=document.createElement('iframe');f.src=location.pathname;f.style.cssText='position:fixed;top:0;left:0;width:1200px;height:900px;z-index:99999;background:#fff';document.body.appendChild(f)` để xem trang ở viewport 1200×900.

### Theme
- Control panel có một theme duy nhất: **bàn điều khiển navy** theo thiết kế Control11 (Revision 11) của artifact; trang Scene và trang bốc thăm cùng một kiểu. Token khai báo trong `:root` của `globals.css` (`color-scheme: dark`): nền `#141A27` (thêm quầng xanh góc trên trái, đỏ góc dưới phải ở `.console-backdrop`), card `#262D3D`, tile `secondary` `#2A3243`, hover `accent` `#343D50`, viền `#363F52`, accent xanh `#2E8BF5` (`primary`, nút chính đặc màu xanh), đỏ bắn `fire`, vàng `warning`, xanh lá `success`, chữ mờ `dim`. Không có theme sáng, không dùng `dark:`.
- Bo góc (`--radius: 0.75rem`). Mỗi khối là một **card** tách nhau bằng khoảng cách: `ConsoleGrid` là grid `gap-3`, mỗi card dùng chung lớp `consoleCard` (`rounded-xl border bg-card shadow-card`). Danh sách bên trong card (ô kết quả, các bước roll lại, tên giải) là các tile `rounded-lg bg-secondary` cách nhau `gap-1.5`, không phải đường kẻ 1px.
- Mỗi card có nhãn nhỏ `NHÃN` (HOA, `text-dim`) và số thứ tự trong một pill ở góc phải (`ConsoleCell label number title`); pill xanh lá khi phím đang bật hoặc ở ô trạng thái. Top bar là một card: ô logo Milwaukee đỏ (`.brand-tile`), tên app, các tab dạng pill đánh số `01 …` (tab đang mở đặc màu xanh), rồi trạng thái kết nối và các nút.
- Thao tác lớn là **phím card** (`ConsoleKey`): icon nằm trên một tile nhỏ; `pressed` (đang bật, nền xanh `primary-subtle` có viền xanh), `tone="fire"` (phím bắn: card ánh đỏ, icon trên tile đỏ Milwaukee, `active` khi đang giữ), `tone="armed"` (chờ bấm lần hai). Ô trạng thái (số lớn + vài dòng nhãn · giá trị) dùng `ConsoleStatus`, không tự viết lại.
- **Bước nguy hiểm hỏi lại bằng bấm hai lần**, không mở dialog: bấm lần đầu phím chuyển `armed` ("Bấm lần nữa"), tự huỷ sau 4 giây (Xoá kết quả).
- **Cài đặt áp dụng ngay** khi đổi (stepper, công tắc, chip), không có nút Lưu chung; ô chữ lưu khi Enter hoặc rời ô.

---

## 12. Đa ngôn ngữ (i18n)

App hỗ trợ **tiếng Anh (`en`, ngôn ngữ gốc)** và **tiếng Việt (`vi`)**. Hệ thống tự viết, nằm ở `src/lib/i18n/`, không dùng thư viện ngoài và không có locale trên URL (link giữ nguyên ở cả hai ngôn ngữ).

```
src/lib/i18n/
├── config.ts            # LOCALES, DEFAULT_LOCALE ("en"), tên hiển thị, tag Intl (en-GB, vi-VN)
├── locale-store.ts      # ngôn ngữ đang chọn, lưu localStorage ("lucky-draw.locale")
├── i18n-provider.tsx    # I18nProvider (gắn trong app/providers.tsx), useLocale()
├── use-t.tsx            # useT(): hook dịch cho component
├── translate.ts         # translate(): dịch ngoài component (zod, helper, lib)
├── format-message.ts    # {name}, {count, plural, one {...} other {...}}
├── dictionaries.ts      # ghép các namespace
└── messages/{en,vi}/    # mỗi khu vực một file: common, ui, nav, errors, draws, participants, prizes, settings
```

- **Mọi chữ người dùng thấy** (nhãn, nút, placeholder, `aria-label`, tooltip, toast, thông báo lỗi validate) lấy từ từ điển. Không viết chuỗi tiếng Anh/Việt thẳng trong TSX.
- Trong component: `const t = useT();` rồi `t("draws.newBoard")`, `t("draws.drawnOf", { count, total })`. Câu có markup: `t.rich("key", { name, b: (text) => <strong>{text}</strong> })` với message `"Set <b>{name}</b> inactive?"`.
- Ngoài component (schema zod, hàm thuần, `lib/`): `translate("key", params)`. Message của zod phải là hàm để đọc lúc validate: `z.string().min(1, { error: () => translate("products.enterName") })`.
- Bảng tra cứu ở cấp module (option của filter, nhãn theo enum) không được giữ chuỗi đã dịch sẵn: hoặc tạo trong lúc render (`const options = () => [...]`), hoặc dùng getter `get label() { return translate(...) }`.
- **Thêm key:** thêm vào `messages/en/<namespace>.ts` trước, rồi cùng key vào `messages/vi/<namespace>.ts`. File `vi` có kiểu `typeof en`, thiếu key thì `tsc`/`next build` báo lỗi. Key gõ sai cũng báo lỗi (key có kiểu `MessageKey`). Namespace mới thì đăng ký trong `dictionaries.ts`.
- Số nhiều: `"{count, plural, one {# asset} other {# assets}}"`; tiếng Việt chỉ cần `"{count} tài sản"`. `=0 {...}` cho trường hợp 0.
- Ngày giờ, số: dùng `formatDate`, `formatDateTime`, `formatTime`, `formatNumber` trong `@/lib/format`; chúng tự theo ngôn ngữ đang chọn.
- Lỗi API: `getErrorMessage()` dịch các mã lỗi đã biết (`ERROR_MESSAGES` trong `lib/api-error.ts`); mã khác hiện message của backend (tiếng Anh).
- Đổi ngôn ngữ: `LanguageSwitcher` (`components/forms/language-switcher.tsx`) ở top bar của control panel và trang 404. Đổi ngôn ngữ sẽ mount lại cây component bên dưới `I18nProvider` (dữ liệu React Query vẫn giữ), nên mọi chuỗi, kể cả chuỗi tính ngoài component, đều được dịch lại.
- Server luôn render ngôn ngữ mặc định (`en`); client chuyển sang ngôn ngữ đã lưu ngay sau hydrate, nên không lệch hydration.
- Tiếng Việt thường dài hơn tiếng Anh 20-40%: khi thêm nhãn, kiểm tra cả hai ngôn ngữ ở 1200×900 (mục Scaling).
- Tên thương hiệu (Lucky Draw, Milwaukee), mã người tham gia và tên giải do người dùng đặt không dịch. Màn chiếu giữ chữ của thiết kế sự kiện (LUCKY DRAW, HỦY).

---

## 13. Checklist khi thêm feature mới

1. Đọc controller và DTO tương ứng trong `backend/src/<module>/`.
2. Tạo `src/features/<feature>/types.ts` mirror các DTO.
3. Tạo `api/<entity>-keys.ts`, rồi mỗi endpoint một file trong `api/`.
4. Làm theo **mục 0 (Components first)**: cài primitive shadcn còn thiếu, viết component dùng chung trong `src/components/`, rồi mới viết UI của feature trong `features/<feature>/components/`.
5. Thêm route vào `config/paths.ts`, tạo `app/(control)/control/<route>/page.tsx` ghép component, thêm mục nav vào `items` của `app/(control)/_components/control-frame.tsx` (trang của khu bốc thăm thì thêm vào `DRAW_ITEMS` cùng file).
6. Mọi filter/picker lấy lựa chọn từ backend: tải đủ qua `useAll<Entity>()` và bật `searchable` (xem **mục 11, Bộ lọc và picker lấy lựa chọn từ backend**).
7. Mọi chữ người dùng thấy đi qua từ điển, có đủ key ở `en` và `vi` (xem **mục 12**).
8. Mọi bảng danh sách theo **mục 11, Bảng dữ liệu**: kéo đổi độ rộng cột và sort phía backend ở mọi cột có dữ liệu.
9. Chạy `npm run lint` và `npm run build`. Cả hai phải pass.

---

## 14. Chạy dự án

```bash
cp .env.example .env.local   # API_BASE_URL trỏ tới backend (mặc định http://localhost:3000)
npm install
npm run start:dev            # http://localhost:3001 (PORT trong .env)
npm run lint
npm run build
```

---

## 15. Riêng của Lucky Draw

Những chỗ app này khác Office Supply, có chủ đích:

- **Hai màn hình.** `/control` (YEP Control, control panel theo đúng convention ở trên) và `/display` (màn chiếu, mở trên máy chiếu, F11). Hai màn hình không nói chuyện trực tiếp với nhau: control gửi lệnh tới backend, backend đẩy live state qua SSE tới mọi màn hình.
- **Cây Section → Scene → Action** (`show-script.ts`). `SHOW_SECTIONS` là các tiết mục của chương trình (Singing chưa có scene, Lucky Draw có 7 scene 00–06); mỗi scene có các action, mỗi action là một `stage.showCue`. Action có `opensDraw` (4.1 giải khuyến khích, 6.1 giải tư) là cửa vào khu bốc thăm. Logic nằm trong `useShowControls`: `runAction(i)` chạy action (action `opensDraw` chạy cue nếu chưa chiếu rồi mở `/control/draw`), Tiếp/Lùi đi theo thứ tự action, Chạy lại gửi lại action đang chiếu, Đóng băng giữ khung hình. Phím số 0–6 chạy action đầu của scene.
- **Home (`/control`)** là `ShowConsole`: cột Section (bấm chỉ đổi phần đang xem), lưới scene của section (mỗi scene một thẻ với các action; action `opensDraw` là nút xanh có tóm tắt bảng), và khung Đang chiếu bên phải (Section / Scene / Action hiện tại, đồng hồ, action kế, nút Tiếp lớn, Lùi/Chạy lại/Đóng băng, nền màn chiếu). Top bar có ba tab: Home, Người tham gia (`/control/participants`), Cài đặt (`/control/settings`: chỉ cài đặt chung của cả chương trình: tên giải, màu nền, độ tối nền, âm thanh, pháo hoa).
- **Khu bốc thăm (`/control/draw/*`).** Khi đường dẫn nằm dưới `/control/draw`, `ControlFrame` đổi tab thành Điều khiển / Người tham gia / Kết quả / Cài đặt và `ControlShell` hiện nút mũi tên về Home (`back`) cùng "Lucky Draw · Scene NN" và tên giải đang bốc. Điều khiển (`ControlPad`) là các `ConsoleKeyGroup`: Header, Bảng, Bảng mới, mỗi nhóm có IN trên OUT dưới; nút bắn là một ô lớn như các ô khác; hàng dưới là trạng thái và Xoá kết quả. Người tham gia dùng lại bảng ở ngoài. Kết quả (`ResultsView` + `BoardColumns`) hiện mọi bảng của giải đang bốc, mỗi bảng một cột (Bảng 01, Bảng 02, …; bảng cũ lấy qua `GET /draws/results`, bảng đang chiếu lấy từ live state và chỉ bảng này chọn để roll lại được). Cài đặt là kiểu hiện tên và bảng thẻ (số thẻ/bảng, tốc độ bắn, không bốc trùng, dãy số). `/` chuyển sang `/control`; `/control/show` và `/control/results` cũ chuyển sang đường mới (`next.config.ts`).
- **Bảng Người tham gia như một trang tính**: cột #, Mã nhân viên, Họ tên, Phòng ban, Ngày tạo, Trạng thái. Họ tên và Phòng ban sửa ngay trong ô (`EditableCell`: bấm để sửa, Enter/rời ô để lưu, Esc huỷ); nút cuối dòng đổi Active/Inactive; "Thêm người" mở một dòng nhập ở đầu bảng (`NewParticipantRow`, Enter lưu rồi nhập tiếp); "Nhập danh sách" mở dialog dán từ Excel (Mã, Tên, Phòng ban cách nhau bằng tab) hoặc chọn CSV, thay cả danh sách.
- **Màn chiếu là một sân khấu 1920×1080 cố định**, scale theo cửa sổ (`useStageScale`, viền đen hai bên). Vì vậy trong `features/draws/components/display/` kích thước viết bằng px (`h-[1080px]`), không theo luật rem của mục 11. Luật scaling 1200×900 / 1920×1080 vẫn áp dụng đầy đủ cho control panel.
- **Màu và font của màn chiếu** là của thiết kế sự kiện: Barlow Condensed, Be Vietnam Pro và Lilita One (chữ LUCKY DRAW, cả của show lẫn của header) (`display-fonts.ts`, qua next/font), bảng màu đỏ-vàng trong `globals.css` (lớp `ld-*`, mục "The big screen"). Không dùng các lớp `ld-*` hay các font này ở control panel; control panel chỉ dùng token theme, Lexend và JetBrains Mono.
- **Màn chiếu dùng three.js.** Mọi thứ vẽ và chuyển động trên màn chiếu (nền, thẻ, ô quay số, đinh, chữ trên thẻ, hạt sáng, pháo hoa, confetti, hiệu ứng chuyển bảng, làm tối nền) do engine three.js vẽ trên một canvas WebGL duy nhất (`DrawScene`).
  - Hiệu ứng mới cho màn chiếu viết trong `engine/` (mesh, shader trong `shaders.ts`, hạt trong `particles.ts`), không viết bằng CSS animation, DOM, SVG, hay thư viện khác (Pixi, GSAP, Lottie, canvas 2D vẽ thẳng lên trang).
  - Canvas 2D chỉ được dùng để **tạo texture** cho three.js (`glyph-atlas.ts`, `card-overlay.ts`), không hiện trực tiếp.
  - Mọi animation chạy theo vòng frame của `DrawScene` (`requestAnimationFrame` + `Timeline`), không dùng `setTimeout`/`setInterval` riêng cho từng hiệu ứng.
  - Engine tự dọn GPU: object nào tạo geometry, material, texture thì `dispose()` chúng trong `dispose()` của mình.
  - Ngoại lệ hiện có: header (`display-header.tsx`: logo, chữ LUCKY DRAW, ô giải) đang là DOM/CSS (lớp `ld-*`), vì người dùng đã chọn bản CSS sau khi thử bản three.js. Đừng thêm hiệu ứng CSS mới vào đó; nếu làm lại header thì làm bằng three.js.
- **Engine three.js** ở `features/draws/components/display/engine/`: mỗi file một việc (`scene` điều phối, `card` một thẻ, `card-overlay` chữ trên thẻ, `particles`, `shaders`, `sound`, `layout`, `glyph-atlas`, `timeline`, `math`). Show trước khi bốc thăm nằm trong `engine/show/`, cũng mỗi file một việc: `show-stage` điều phối các scene (camera và ánh sáng riêng, vẽ giữa nền và bảng), `logo` (Scene 01: logo trắng giữa hai vòng chữ văn hoá Milwaukee, ảnh `public/show/culture-ring-*.png`, hai vòng quay chậm ngược chiều nhau), `gift-box`, `gift-scene`, `sparks`, `glitter`, `confetti`, `pop-debris`, `title-letters`, `prize-flyers`, `prize-showcase`, `silver-lettering`, `studio`, `layout` (vị trí và ảnh trong `public/show/`), `gpu` (`GpuBag`: mỗi phần tự dispose GPU của mình). Engine không biết API: `scene-sync.ts` so hai live state liên tiếp rồi gọi `DrawScene` (`playShow`, `setShowPaused`, `showBoard`, `reveal`, `setBoardVisible`, `startReroll`, `stopReroll`, `finishReroll`). Bảng và header chỉ hiện ở scene Board. Phím Bảng mới in tạo bảng mới và bật `stage.boardIntro`: màn chiếu hiện trang "GIẢI KHUYẾN KHÍCH · LƯỢT N" (`board-intro.ts`, Revision 11-a, Kiểu A) thay cho bảng và header, đứng yên tới khi bấm Bảng mới out (`boardIntro: false`); trang tan đi trong lúc bảng lướt vào, header vào theo. Trong lúc trang đang hiện không bắn được thẻ (backend trả về `Unavailable`). Màn chiếu mở giữa chừng một scene thì chạy nhanh tới đúng chỗ (tối đa 12 giây). Backend quyết định ai trúng và scene nào chiếu; engine chỉ diễn.
- **Phím bắn**: giữ nút Hold to Fire hoặc Space/Enter/Page Down/→/↓ (remote trình chiếu) ở control panel. `useHoldFire` gửi `POST /draws/hold` `{ holding: true }` mỗi 250 ms khi đang giữ, `false` khi thả; backend tự dừng nếu 900 ms không có nhịp.
- **Bảng không phân trang**: Results là các cột bảng (tối đa 50 dòng mỗi bảng), không phải bảng danh sách, nên không có `SortableHead`/`TablePagination`. Bảng Participants thì theo đủ mục 11.
