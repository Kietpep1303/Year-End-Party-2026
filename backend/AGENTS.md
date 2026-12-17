# AGENTS.md

Hướng dẫn cho agent khi làm việc trong repo này.

## Quy trình bắt buộc

1. **Đọc `libs/docs/syntax-style.md` trước tiên**, trước khi đọc, viết hoặc sửa bất kỳ code nào. Mọi code TypeScript/NestJS trong repo phải theo style trong file đó.
2. **Mọi code viết hoặc sửa phải theo convention** của repo: `libs/docs/syntax-style.md` (format, DRY), `libs/docs/project-overview.md` (nghiệp vụ, endpoint, luật dữ liệu) và file này. Không tự ý lệch convention dù thấy cách khác hay hơn.
    - **Người dùng yêu cầu điều gì trái convention thì phải hỏi lại trước khi làm.** Nói rõ yêu cầu đó lệch với rule nào (trích file và rule), làm theo sẽ ra sao, rồi hỏi người dùng có chắc chắn không. Chỉ làm sau khi người dùng xác nhận. Không tự đoán là người dùng nói nhầm hay cố ý.
    - Người dùng xác nhận là cố ý và rule cũ đã lỗi thời thì **cập nhật doc tương ứng** trong cùng lần sửa đó, để code và doc không lệch nhau.
    - Code đã có sẵn mà lệch convention thì báo cho người dùng, không tự sửa ngoài phạm vi được giao.
3. **Mọi thao tác với database phải dùng transaction và chống race condition toàn diện.** Transaction một mình không chống được race: Postgres mặc định `READ COMMITTED`, hai request vẫn có thể cùng đọc "chưa có", cùng qua validate rồi cùng ghi. Khi viết hoặc sửa code đụng tới DB, đảm bảo:
    - **Mọi lệnh ghi** (create, update, delete, set active, ...) nằm trong `this.dataSource.transaction(...)` ở service, kể cả khi chỉ ghi một câu lệnh. Một hành động của người dùng là **một** transaction; các bước phụ kéo theo chạy chung transaction đó bằng cách truyền `transactionManager` xuống.
    - **Repository**: method ghi nhận `manager: EntityManager` bắt buộc, method đọc nhận `manager?: EntityManager`. Không đặt default kiểu `manager = this.dataSource.manager` (đó là lối ghi ngoài transaction). Service không gọi TypeORM trực tiếp, muốn ghi bảng nào thì thêm method vào repository của bảng đó.
    - **Pattern bắt buộc: lock → đọc lại → validate → ghi.** Mọi validate dựa trên trạng thái hiện tại của DB (tồn tại, trùng tên, trạng thái hợp lệ) phải chạy **trong** transaction, **sau** khi lock row gốc. Validate ngoài transaction để fail nhanh thì được, nhưng phải validate lại dưới lock.
    - **Lock row trần** (chỉ select id) bằng `setLock('pessimistic_write')` trong một method `lockXById` của repository, rồi đọc lại đầy đủ quan hệ bằng `manager`. Không gắn `FOR UPDATE` vào query có `LEFT JOIN`.
    - **Lock cái gì:** đổi trạng thái hoặc sửa entity thì lock chính row đó. Luật "chỉ một X cho mỗi Y" hoặc đếm con để quyết định cha thì lock row **cha** Y. Duy nhất toàn bảng khi tạo mới (ví dụ tên location trùng) chưa có row để lock thì dùng advisory lock theo giá trị: `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`. Counter dùng `UPDATE ... SET x = x + 1`.
    - **Thêm unique index** ở DB cho mọi luật "duy nhất" khi làm được. Lock để trả lỗi đẹp, index là lưới an toàn cuối cùng.
    - **Thứ tự lock cố định cha → con** để tránh deadlock (ví dụ `locations` cha trước, location con sau). Lock nhiều row cùng bảng thì sắp theo id. Cần lock con mà chỉ biết id con thì đọc (không lock) để lấy id cha, lock cha, rồi mới lock con.
    - **Optimistic check** khi người dùng quyết định trên nội dung đã đọc từ trước: lưu cột `version` (default 1, mỗi lần sửa `+1`), khi ghi thì lock và so `version`. Lệch thì trả `409 CONFLICT`.
    - **Không `Promise.all` trên cùng một `EntityManager`** (một connection chỉ chạy một query một lúc). Dùng `for ... of` + `await`. Mọi Promise đều phải `await`.
    - **Để ngoài transaction** chỉ những việc không phụ thuộc trạng thái DB hoặc không rollback được: validate thuần trên DTO, hash password, gửi mail hoặc gọi dịch vụ ngoài (gửi **sau** khi commit, best-effort).
4. **Mọi API danh sách (`GET` phân trang) phải sort được theo mọi cột mà bảng ở frontend hiện.** Nhận `sortBy` (giá trị cho phép khai báo bằng `@IsIn` và một hằng số `..._SORT_FIELDS` dùng chung cho DTO và swagger) cùng `sortOrder`, sort trong SQL trên toàn bộ dữ liệu rồi mới phân trang (`offset`/`limit`), luôn kèm tie-breaker ổn định (cuối cùng là `id`). Cột là số đếm (số asset, số dòng...) thì sort bằng subquery `COUNT(*)` qua `addSelect(..., 'count_sort')`; giá trị null xếp cuối (`NULLS LAST`). Thêm e2e gọi thử từng `sortBy` với cả `asc` và `desc`, và ghi các giá trị sort vào `libs/docs/project-overview.md`.
