# Project Overview

Tài liệu mô tả mục đích của app, những gì đã làm xong và các luật dữ liệu. Đọc cùng `syntax-style.md` (style code) và `AGENTS.md` (transaction, chống race condition).

## Mục đích

App chạy **bốc thăm may mắn** trong sự kiện, gồm hai màn hình:

1. **Màn hình chiếu** (display, toàn màn hình 1920×1080): bảng tối đa 50 thẻ. Mỗi lần "bắn" một thẻ, cây đinh đóng vào, các reel chạy rồi dừng ở mã người trúng, tên hiện ra sau.
2. **Bảng điều khiển** (control panel): giữ phím bắn, đổi giải đang chiếu, ẩn/hiện header và bảng, tạo bảng mới, xoá kết quả, roll lại người vắng mặt, sửa tên giải, cài đặt và danh sách người tham gia.

Backend giữ **toàn bộ** dữ liệu bốc thăm. Người trúng được chọn ở backend (random mật mã, `crypto.randomInt`) ngay khi tạo bảng, giữ kín với cả hai màn hình tới khi thẻ được bắn. Hai màn hình chỉ hiển thị trạng thái backend gửi xuống, nên tải lại màn nào cũng không mất gì.

## Thuật ngữ

| Thuật ngữ | Nghĩa |
| --- | --- |
| Participant | Một người có thể trúng: `code` (tối đa 8 ký tự `0-9`, `A-Z`, `-`, `#`, viết hoa; mỗi ký tự là một reel trên thẻ) và `name`. |
| Roster | Toàn bộ danh sách participant đang active, gửi lên dạng text. Roster rỗng thì bốc **số** trong khoảng `minNumber..maxNumber`. |
| Prize tier | Một trong 6 hạng giải: `Special`, `First`, `Second`, `Third`, `Fourth`, `Consolation`. Mỗi hạng có tên riêng (`name`, rỗng thì dùng tên mặc định "Special Prize"...). |
| Round | Từ lần "xoá kết quả" này tới lần sau, chung cho mọi giải. "No repeat" xét người trúng của mọi giải trong round đang mở: ai đã trúng giải khuyến khích thì không được bốc trúng giải tư. |
| Board | Một bảng tối đa 50 thẻ (5 thẻ một hàng) của **một** giải. Mỗi giải có dãy bảng riêng trong round (bảng 1, 2... của giải tư đánh số lại từ 1). Bảng mới nhất của giải đang chiếu, trong round đang mở, là bảng đang chiếu; giải chưa có bảng thì màn chiếu không có bảng. |
| Cell (thẻ) | Một thẻ của bảng, ở `position` 0..49. Có người trúng (participant hoặc số) chọn sẵn; `revealed_at` khác null là đã bắn. |
| Base | Số người đã trúng giải của bảng, trong round, trước bảng này. Thẻ thứ k hiện số thứ tự `base + k + 1`. |
| Reroll | Người trúng không có mặt: huỷ thẻ, thẻ roll sang người khác. Người bị huỷ không được bốc lại trong round. |
| Stage | Thứ đang hiện trên màn chiếu: scene đang chiếu (show trước khi bốc thăm, hoặc bảng), header vào/ra, bảng vào/ra, hạng giải đang chiếu, reroll đang chạy. |
| Live state | Toàn bộ những gì hai màn hình hiển thị, gửi nguyên khối mỗi khi có thay đổi. |

## Không có đăng nhập

Bản này **chưa có đăng nhập**: ai gọi được API là điều khiển được bốc thăm. Chạy trong mạng nội bộ của sự kiện. Câu hỏi mở: có cần mã PIN hoặc tài khoản cho bảng điều khiển không (màn chiếu chỉ đọc).

## Module

### Participants (`src/participants`, schema `participants`)

- Bảng `participants.participants`: `code` unique (`UQ_participants_code`, check viết hoa, đã trim), `name` (tối đa 120 ký tự), `department` (phòng ban, tối đa 120 ký tự, rỗng nếu chưa có), `is_active`. Không bao giờ xoá (trigger `TRG_participants_prevent_delete`).
- `GET api/v1/participants`: danh sách phân trang (`limit` tối đa 1000), `search` theo mã, tên hoặc phòng ban (`%` và `_` khớp chính nó), `isActive` (`true` mặc định, `false`, `all`).
    - **Sort** (`sortBy` + `sortOrder`, sort trong SQL rồi mới phân trang, tie-breaker `id`, `NULLS LAST`): `code` (mặc định), `name`, `department`, `isActive`, `createdAt`, `updatedAt`. Hằng số `PARTICIPANT_SORT_FIELDS`.
- `POST api/v1/participants` với `{ code, name, department? }`: thêm một người (active). Mã trim, viết hoa, 1–8 ký tự `[0-9A-Z#-]`. Chạy dưới advisory lock `participants.roster`; mã đã có thì `409 PARTICIPANT_CODE_EXISTS` (`errorDetails.code`).
- `PATCH api/v1/participants/:id` với `{ name?, department?, isActive? }` (chỉ field gửi lên thay đổi; `null` bị từ chối): sửa một người, lock row trước. Không có thì `404 PARTICIPANT_NOT_FOUND`.
- `PUT api/v1/participants` với `{ text }`: thay **toàn bộ** roster.
    - Mỗi dòng một người (`;` cũng là xuống dòng). Nhận theo thứ tự: `1001<TAB>Tên<TAB>Phòng ban` (paste từ Excel, import CSV; cột phòng ban tuỳ chọn), `1001 - Tên` (dấu `-`, `–`, `,`, `:`, `|`), `1001 Tên` (mã bắt đầu bằng số), `1001` (chỉ mã), `Tên` (không mã: mã là số thứ tự trong danh sách, `001`, `002`...). Mã viết hoa; tên chuẩn hoá NFC, gộp khoảng trắng.
    - Dòng không đọc được (mã quá 8 ký tự `CodeTooLong`, ký tự lạ `CodeCharacters`, tên quá 120 ký tự `NameTooLong`, phòng ban quá 120 ký tự `DepartmentTooLong`) thì trả `400 PARTICIPANT_ROSTER_INVALID`, `errorDetails` liệt kê tối đa 20 dòng, **không lưu gì**.
    - Mã trùng: giữ dòng đầu, trả trong `duplicateCodes`.
    - Mã mới thì tạo; mã đã có thì đổi tên, đổi phòng ban (chỉ khi dòng có cột phòng ban) và active lại; mã active không có trong roster thì set inactive. Trả `{ active, created, updated, deactivated, duplicateCodes }`.
    - Chạy dưới advisory lock `participants.roster` (chỉ lần lưu roster tạo participant, nên key này cũng giữ luật "một row mỗi mã" khi tạo; unique index là lưới an toàn).
- Việc đọc file CSV thành text (đoán dấu phân cách, bỏ dòng tiêu đề `code`/`mã`/`stt`/`id`/`số`) làm ở frontend (`features/participants/utils/csv-to-roster.ts`), backend chỉ nhận text.

### Prizes (`src/prizes`, schema `prizes`)

- Bảng `prizes.prizes`: đúng 6 row do migration tạo (khoá chính `tier`, enum `prizes.prizes_tier_enum`, `sort_order` 1..6), `name` tối đa 80 ký tự đã trim. Không thêm, không xoá.
- `GET api/v1/prizes`: 6 hạng từ cao xuống; mỗi hạng có `name` (có thể rỗng) và `displayName` (tên hiện trên màn chiếu: `name`, rỗng thì tên mặc định `PRIZE_DEFAULT_NAMES`).
- `PATCH api/v1/prizes/:tier` với `{ name }`. Tier sai trả `400 HTTP_EXCEPTION` (ParseEnumPipe).
- **Không có cột `version`** (lệch luật optimistic check của `AGENTS.md`, có chủ ý): tên giải là một giá trị đặt thẳng, hai người cùng gõ thì người sau thắng là đúng bản chất, và row không có field nào khác để một lần ghi cũ đè mất.

### Settings (`src/settings`, schema `settings`)

- Bảng `settings.draw_settings`: đúng một row (`id = 1`, `CHK_draw_settings_single_row`), migration tạo với giá trị mặc định. Giới hạn trong `SETTINGS_LIMITS` (`libs/common/constants/settings.constants.ts`), trùng với check constraint của bảng và stepper ở frontend.

| Field | Giới hạn | Mặc định | Nghĩa |
| --- | --- | --- | --- |
| `winnersPerBoard` | 30..50 | 50 | Số thẻ mỗi bảng mới. |
| `minNumber`, `maxNumber` | 0..999999, min ≤ max | 0, 999999 | Khoảng số khi roster rỗng. Số hiện đủ chữ số của `maxNumber` (`000042`). |
| `noRepeat` | | true | Người đã trúng trong round không được bốc lại. |
| `firePerSecond` | 1..20 | 5 | Số thẻ bắn mỗi giây khi giữ phím. |
| `nameDelaySeconds` | 0..6 | 1 | Số giây từ lúc mã dừng tới lúc tên hiện. |
| `nameStyle` | `Stamp`, `Rise`, `Type`, `Flip`, `Mix` | `Stamp` | Kiểu tên hiện ra. `Mix` xoay vòng 4 kiểu theo thẻ. |
| `backgroundColor` | `Red`, `Steel` | `Red` | Màu nền màn chiếu (đỏ hoặc bạc). Scene giải tư luôn dùng nền của giải. |
| `darknessPercent` | 0..60 | 22 | Độ tối nền của màn chiếu. |
| `sound`, `fireworks` | | true | Âm thanh, pháo hoa trên màn chiếu. |

- `GET api/v1/settings`, `PATCH api/v1/settings` (chỉ field gửi lên thay đổi; `null` bị từ chối), `POST api/v1/settings/reset` (về mặc định, giữ tên giải).
- `minNumber > maxNumber` sau khi gộp với giá trị hiện tại thì trả `400 SETTINGS_NUMBER_RANGE_INVALID`, kiểm dưới lock row.
- **Không có cột `version`** (có chủ ý, như prizes): mỗi field là giá trị tuyệt đối, màn hình cũ chỉ ghi đè đúng field người dùng của nó vừa đổi. Luật liên field duy nhất (min ≤ max) kiểm dưới lock.

### Draws (`src/draws`, schema `draws`)

Bảng:

- `draws.rounds`: `number` unique; tối đa một round mở (`ended_at` null, `UQ_rounds_open`).
- `draws.boards`: `round_id`, `prize_tier` (giải của bảng), `number` (1, 2, 3... trong các bảng của giải đó trong round, `UQ_boards_round_id_prize_tier_number`), `base`.
- `draws.cells`: `board_id`, `position` 0..49 (`UQ_cells_board_id_position`), người trúng là **đúng một** trong `participant_id` / `number_value` (`CHK_cells_one_source`), `code`, `name` (chép lúc chọn, đổi roster sau không ảnh hưởng), `revealed_at`, `prize_tier` (giải của bảng, ghi lúc bắn; có khi và chỉ khi đã bắn), `reroll_count`.
- `draws.rerolls`: append-only (trigger chặn UPDATE/DELETE): người cũ → người mới của một thẻ, `created_at` = `clock_timestamp()`.
- `draws.stage`: một row (`id = 1`): `header_visible`, `board_visible`, `board_intro` (màn chiếu đang hiện trang "BẢNG NN · NN NGƯỜI TRÚNG" thay cho bảng), `prize_tier`, `reroll_phase` (`Rolling`, `Stopping` hoặc null) và `reroll_positions` (rỗng khi và chỉ khi không có reroll, `CHK_stage_reroll`), `board_shown_at`, `show_cue` (`Background`, `Logo`, `GiftBox`, `GiftOpen`, `Prize` hoặc `Board`; mặc định `Board`), `show_cue_at` (lúc scene bắt đầu), `show_paused`.
- Không bảng nào xoá được (trigger).

**Khoá:** mọi lệnh ghi của module draws lock row `draws.stage` trước (lock của cả cuộc bốc thăm), rồi mới tới round → board → cells theo `position`. Vì vậy các thao tác bốc thăm chạy tuần tự, không cần advisory lock riêng.

Chọn người trúng (`utils/drawPicker.util.ts`):

- Roster có người active thì chọn participant, không thì chọn số trong `minNumber..maxNumber`.
- Không chọn: người đã bị reroll ra khỏi round (vắng mặt); với `noRepeat`, thêm mọi người đã trúng (thẻ đã bắn) trong round; khi reroll, thêm mọi người đang nằm trên bảng hiện tại (kể cả thẻ chưa bắn).
- Fisher-Yates từng phần với `crypto.randomInt`. Khoảng số rộng thì random tới khi gặp số trống; còn ít số trống (≤ 20000) thì liệt kê rồi xáo.

Endpoint (`api/v1/draws`). Các lệnh của người điều khiển trả về live state mới (`LiveStateResponseDto`):

- `GET live`: live state hiện tại.
- `GET results?prizeTier=`: mọi bảng của một giải trong round đang mở (`{ prizeTier, roundNumber, boards }`, bảng theo số tăng dần, cùng dạng `board` của live state). Đọc trong `REPEATABLE READ`; thẻ đang reroll `Rolling` chỉ bị ẩn ở bảng mới nhất của giải đang chiếu, như live state.
- `GET events` (SSE, `text/event-stream`): gửi ngay live state mới nhất, rồi mỗi lần đổi (event `live`), `ping` mỗi 15 giây. `?client=display` thì được đếm vào `displaysConnected` (bảng điều khiển hiện đèn "đã nối màn hình chiếu").
- `POST boards`: tạo bảng tiếp theo của giải đang chiếu trong round đang mở (tạo round 1 nếu chưa có), chọn `winnersPerBoard` người (ít hơn nếu hết người, 0 thì bảng `Empty`), `base` = `base` bảng trước của giải đó + số thẻ đã bắn của nó; đưa bảng lên sau trang của nó (`board_visible`, `board_intro` = true, `board_shown_at` = bây giờ; phím Bảng mới in). `POST rounds` (xoá kết quả) cũng vậy với bảng 01. Đang reroll thì `409 DRAW_REROLL_IN_PROGRESS`.
- `POST rounds`: xoá kết quả của mọi giải: đóng round đang mở, mở round mới với bảng đầu tiên của giải đang chiếu; kết thúc reroll còn dở.
- `PATCH stage`: `headerVisible`, `boardVisible` (đang reroll thì `409 DRAW_REROLL_IN_PROGRESS`; đưa bảng vào thì đặt lại `board_shown_at`), `boardIntro` (false: tắt trang trước bảng, bảng lướt vào, đặt lại `board_shown_at`; phím Bảng mới out; đang reroll thì `409`), `prizeTier` (đổi giải là đổi bảng đang chiếu sang bảng của giải đó: tắt trang trước bảng, đặt lại `board_shown_at`; đang reroll thì `409`), `showCue` (chạy scene đó từ đầu, gửi lại cùng scene là phát lại; đặt `show_cue_at` = now và `show_paused` = false; scene khác `Board` khi đang reroll thì `409 DRAW_REROLL_IN_PROGRESS`; từ show quay về `Board` thì đặt lại `board_shown_at`), `showPaused` (giữ scene ở khung hình hiện tại).
- `POST hold` với `{ holding }`: phím bắn (xem dưới).
- `POST rerolls` với `{ positions }` (1..8 vị trí khác nhau): các thẻ phải có trên bảng (`404 DRAW_CELL_NOT_FOUND`) và đã bắn (`409 DRAW_CELL_NOT_REVEALED`); đang ở scene `Board` (`409 DRAW_SHOW_RUNNING`) và bảng phải đang hiện (`409 DRAW_BOARD_HIDDEN`); không đủ người thì `409 DRAW_NOT_ENOUGH_PARTICIPANTS`. Ghi reroll, đổi người trúng của thẻ (vẫn giữ trạng thái đã bắn và hạng giải), stage sang `Rolling`.
- `POST rerolls/stop`: `Rolling` → `Stopping` (hiện người mới). `POST rerolls/finish`: `Stopping` → hết reroll (thẻ về chỗ). Sai bước thì `409 DRAW_REROLL_PHASE_INVALID`.

Bắn thẻ (`DrawsService.revealNextCell`): lock stage; bảng đang ẩn, đang chiếu trang trước bảng (`board_intro`), đang reroll hoặc màn chiếu đang ở scene show (khác `Board`) thì bỏ qua; chưa hết `BOARD_WIPE_MS` (1,7 giây, thời gian bảng lướt vào trên màn chiếu) kể từ `board_shown_at` thì bỏ qua; lock thẻ chưa bắn đầu tiên theo `position`, ghi `revealed_at` và `prize_tier` = giải của bảng.

Phím bắn (`DrawHoldService`): bảng điều khiển gửi `holding: true` khi nhấn và lặp lại mỗi 250 ms (beat), `holding: false` khi thả. Backend bắn một thẻ ngay, rồi mỗi `1000 / firePerSecond` ms. Quá `HOLD_BEAT_TIMEOUT_MS` (900 ms) không có beat (đóng tab, rớt mạng) thì tự dừng. Timer chạy ở backend để mạng chậm không làm bắn dồn.

Live state (`DrawLiveStateService`):

- Đọc trong một transaction `REPEATABLE READ` (một thời điểm của DB): `round` (`number`, `winnerCount` của mọi giải), `board` (bảng mới nhất của giải đang chiếu; `phase`: `Empty`, `Idle`, `Running`, `Done`; `revealedCount`; `cells`), `stage`, `rerolls` của bảng (cũ trước), `prizes`, `settings`, `participantCount`, `holding`, `displaysConnected`, `revision`.
- Thẻ chưa bắn: `code` và `name` null, chỉ có `codeLength` (số reel). Thẻ đang reroll `Rolling`: người mới cũng ẩn, và reroll mới nhất của thẻ đó ẩn `newCode`/`newName`.
- Mọi module ghi thứ màn hình hiển thị gọi `LiveEventsService.notifyChanged()` (`libs/services/liveEvents.module.ts`) **sau khi commit**; các thay đổi sát nhau (40 ms) gộp thành một live state. `revision` tăng mỗi lần dựng; màn hình giữ bản có `revision` lớn nhất.
- `holding` và `displaysConnected` nằm trong bộ nhớ process. **Chỉ chạy một process backend** (xem `docker-entrypoint.sh`).

## Mã lỗi

`libs/common/enums/errorCode.enum.ts`: participants 1001–1099, prizes 1101–1199, settings 1201–1299, draws 1301–1399 (lỗi nghiệp vụ x001–x049, lỗi service x050–x099); DTO 8001/81xx; chung 9xxx.

## E2E

`test/e2e`: `participants.e2e-spec.ts` (lưu roster, dòng lỗi, search, phân trang, mọi `sortBy` cả `asc` lẫn `desc`), `settingsPrizes.e2e-spec.ts`, `draws.e2e-spec.ts` (bảng, bắn, hạng giải, bảng riêng của từng giải, no repeat giữa các giải, hết người, xoá kết quả, reroll, phím bắn, SSE). Bảng không cho DELETE, nên test làm sạch bằng `TRUNCATE` (`TestContext.resetDatabase`).
