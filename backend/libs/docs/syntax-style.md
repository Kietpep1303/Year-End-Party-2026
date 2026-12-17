# Syntax Style Guide

Ghi chú về cách format code trong dự án này: đẹp, dễ đọc, và áp dụng DRY. Áp dụng cho toàn bộ code TypeScript/NestJS trong repo.

## Nguyên tắc chung

- **Tránh xuống dòng vô tội vạ.** Chỉ xuống dòng khi dòng thực sự dài (vượt quá độ rộng dễ đọc) hoặc khi xuống dòng giúp nhóm các phần liên quan lại với nhau (ví dụ decorator + property của một relationship). Đừng để prettier/formatter tự động xuống dòng những thứ vốn ngắn gọn.
- **Ưu tiên 1 dòng cho những gì ngắn**, kể cả khi có nhiều phần tử (import, object nhỏ, constructor param, method signature ngắn).
- **Xuống dòng khi nội dung dài hoặc là payload/JSON nhiều field** — lúc đó xuống dòng giúp đọc rõ hơn là dồn hết vào 1 dòng.

## Import

Import ngắn thì để nguyên 1 dòng, không tách:

```ts
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
```

Import dài (nhiều item, vượt độ rộng dòng) thì mới xuống dòng, mỗi item 1 dòng:

```ts
// Import dtos.
import {
    CreateUserRequestDto,
    UpdateUserRequestDto,
} from '@src/users/dto/usersRequest.dto';
```

Nhóm import theo loại (entity, dto, enum, ...) bằng comment ngắn phía trên nhóm, ví dụ `// Import entities.`, `// Import dtos.`, `// Import enums.` — giúp scan nhanh khi file có nhiều import.

## Decorator + property (entity, DTO)

Decorator đơn giản, ít field thì để 1 dòng:

```ts
@Column({ name: 'full_name', type: 'varchar' })
fullName: string;

@Column({ name: 'is_active', type: 'boolean', default: true })
isActive: boolean;
```

Decorator có nhiều field (thường từ enum, hoặc nhiều option trở lên) thì xuống dòng cho dễ đọc:

```ts
// Every user holds one or more roles out of Admin, IDM, EHS, and User.
@Column({
    name: 'roles',
    type: 'enum',
    enum: UserRole,
    enumName: 'users_role_enum',
    array: true,
    default: [UserRole.User],
})
roles: UserRole[];
```

Relationship (decorator kép: `@ManyToOne` + `@JoinColumn`) luôn xuống dòng để tách rõ 2 decorator và property, kèm comment nhóm `// --- Relationships ---`:

```ts
// --- Relationships ---
@ManyToOne(() => UsersEntity, { nullable: true })
@JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
createdByUser: UsersEntity | null;
```

## Constructor / Dependency Injection

Constructor chỉ có 1 dependency thì gộp decorator + param vào chung khối, không tách property ra dòng riêng nếu không cần thiết:

```ts
constructor(
    @InjectRepository(UsersEntity) private readonly usersRepository: Repository<UsersEntity>,
) {}
```

Không thêm dòng trống thừa giữa decorator và property của cùng 1 param.

## Method signature

**Đếm param, không đếm ký tự.**

- **Từ 3 param trở xuống → luôn để 1 dòng**, kể cả khi dòng dài (150-170 ký tự là bình thường, cứ để nguyên). Đây là quy tắc cứng: đừng để prettier tự bẻ những signature này xuống dòng.
- **Từ 4 param trở lên → xuống dòng, mỗi param 1 dòng**, có dấu phẩy cuối (trailing comma), kể cả khi từng param rất ngắn.

Lý do chọn đếm param thay vì đếm độ dài: dễ nhớ, và nhìn vào là biết ngay phải format thế nào mà không cần đo dòng. Một signature 3 param dù dài vẫn đọc được vì nó chỉ là một ý; từ 4 param trở lên thì việc tách dòng mới thực sự giúp mắt dò đúng param.

3 param — 1 dòng, dù 162 ký tự:

```ts
async getListOfPolicySets(departmentCostNumberId: string, dto: GetListOfPolicySetsRequestDto): Promise<{ data: DepartmentPolicySetEntity[]; total: number }> {
```

5 param — xuống dòng, dù mỗi param đều ngắn:

```ts
async createDraft(
    departmentCostNumberId: string,
    version: number,
    effectiveFrom: Date,
    createdByUserId: string,
    manager: EntityManager,
): Promise<DepartmentPolicySetEntity> {
```

Quy tắc này áp dụng cho cả method của controller (param có decorator `@Param` / `@Body` / `@Query` / `@CurrentUser` — mỗi decorator + param tính là 1 param):

```ts
// 2 param -> 1 dòng
async createRule(@Param('policySetId', ParseUUIDPipe) policySetId: string, @Body() dto: CreatePolicyRuleRequestDto): Promise<PolicyRuleResponseDto> {

// 3 param -> vẫn 1 dòng
async retirePolicySet(@Param('policySetId', ParseUUIDPipe) policySetId: string, @CurrentUser() currentUser: AccessTokenPayload): Promise<PolicySetResponseDto> {
```

> **Ngoại lệ: `constructor`.** Constructor DI luôn giữ style khối nhiều dòng như ở mục [Constructor / Dependency Injection](#constructor--dependency-injection) ở trên, kể cả khi chỉ có 1 dependency — không áp quy tắc 3 param vào đây.

## Object / Payload dài

Khi tạo object có nhiều field (payload, JSON, entity data), luôn xuống dòng mỗi field 1 dòng — không cố nhồi vào 1 dòng dù ngắn:

```ts
const user = this.usersRepository.create({
    fullName: dto.fullName,
    email: dto.email,
    phoneNumber: dto.phoneNumber ?? null,
    roles: dto.roles,
    createdBy,
});
return await this.usersRepository.save(user);
```

## Arrow function truyền vào 1 lệnh gọi (transaction, callback, ...)

Khi arrow function chỉ có 1 statement/1 lệnh gọi bên trong (ví dụ callback cho `dataSource.transaction`), để nguyên 1 dòng, không tách phần body xuống dòng riêng dù dòng có hơi dài:

```ts
const item = await this.dataSource.transaction((transactionManager) => this.itemsRepository.createItem(dto, transactionManager));
```

## throw CustomException

`throw new CustomException(...)` để 1 dòng, không tách từng argument ra dòng riêng, kể cả khi hơi dài:

```ts
if (!user) throw new CustomException(HttpStatus.NOT_FOUND, ErrorCode.USER_NOT_FOUND, 'User not found.');

if (existingItem)
    throw new CustomException(HttpStatus.CONFLICT, ErrorCode.ITEM_IDM_CODE_ALREADY_EXISTS, 'An item with this IDM code already exists.');
```

Chỉ xuống dòng khi `CustomException` có thêm field phức tạp (ví dụ object option ở tham số thứ 4):

```ts
throw new CustomException(
    HttpStatus.TOO_MANY_REQUESTS,
    ErrorCode.TOO_MANY_LOGIN_ATTEMPTS,
    `Too many failed login attempts. Please try again in ${retryAfterSeconds} seconds.`,
    { retryAfterSeconds },
);
```

## DRY Principle

- Không lặp lại logic query/transform giống nhau ở nhiều nơi — đưa vào 1 method dùng chung trong repository/service.
- Method chỉ làm đúng 1 việc (ví dụ: `getUserById`, `getUserByEmail` — mỗi method 1 cách tìm, không gộp nhiều điều kiện tìm kiếm vào 1 method rồi if/else).
- Nếu 2-3 chỗ dùng chung 1 object option/shape (ví dụ order, where clause), rút ra hằng số hoặc helper thay vì copy-paste.
- Comment nhóm (`// Import dtos.`, `// --- Relationships ---`) dùng nhất quán trong toàn bộ file cùng loại (entity, dto, repository) để dev khác đọc quen mắt, không mỗi file một kiểu.

## Ví dụ tổng hợp (repository)

```ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

// Import entities.
import { UsersEntity } from '@src/users/entities/users.entity';

// Import dtos.
import {
    CreateUserRequestDto,
    UpdateUserRequestDto,
} from '@src/users/dto/usersRequest.dto';

@Injectable()
export class UsersRepository {
    constructor(
        @InjectRepository(UsersEntity) private readonly usersRepository: Repository<UsersEntity>,
    ) {}

    async createUser(dto: CreateUserRequestDto, createdBy: string | null): Promise<UsersEntity> {
        
        const user = this.usersRepository.create({
            fullName: dto.fullName,
            email: dto.email,
            phoneNumber: dto.phoneNumber ?? null,
            roles: dto.roles,
            createdBy,
        });
        return await this.usersRepository.save(user);
    }

    async getUserById(id: string): Promise<UsersEntity | null> {
        return await this.usersRepository.findOne({ where: { id } });
    }
}
```
