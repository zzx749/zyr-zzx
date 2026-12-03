# 绿行 GreenRide · 校园 C2C 电动车租赁交易平台

面向高校校园的 C2C 电动车租赁交易平台：个人车主发布自己的车辆，学生租客浏览、预约并支付，双方在线下自行约定取还车地点与时间完成交接。平台提供身份认证、车辆审核、订单记录、交接照片留存、投诉纠纷处理、佣金结算与提现管理。

> 平台不经营实体门店，不拥有统一车队，不设置统一取还车点，也不安排工作人员现场交接车辆。
>
> 当前为前端演示版本：使用本地模拟数据与 localStorage，不接入真实后端、支付、实名、文件存储或定位服务。

## 技术栈

- React + TypeScript
- Vite
- Tailwind CSS v4
- React Router
- Lucide Icons
- date-fns
- Vitest

## 本地运行

```bash
npm install
npm run dev
```

常用命令：

```bash
npm run typecheck
npm run test
npm run build
npm run preview
```

开发服务器：`http://localhost:5173`

## 入口与演示账号

| 入口 | 地址 | 演示账号 |
|---|---|---|
| 用户端 | `/login` | `13800138000 / demo1234`（租客 + 车主） |
| 车主演示 | `/login` | `13800138002 / demo1234`（个人车主“林同学”） |
| 管理端（统一入口） | `/management/login` | 运营：`13900000001 / operator123`；管理员：`13900000000 / admin1234` |
| 南山大学运营员 | `/management/login` | `13900000002 / operator123`（含退款财务权限） |
| 待审核用户 | `/login` | `13800138001 / demo1234` |

同一用户账号可以同时拥有租客与车主身份，用户端顶部提供“切换车主 / 切换租客”入口。车主认证通过后即可发布车辆。

## 商业模式

- 个人车主自主发布车辆、设置价格与可租时间。
- 租客按校园浏览车辆，选择日期并在线预约、支付。
- 车主接受租赁申请后，双方通过订单沟通，自行约定线下取车、还车地点与时间。
- 双方在交接时上传照片，订单留存交接记录。
- 平台按订单完成时冻结的佣金比例收取服务佣金，生成车主结算记录并支持提现。
- 平台不提供门店、统一取还车点或工作人员现场交接服务。

## 主要页面

### 用户端 / 租客

- `/` 首页：C2C 定位、校园与日期搜索、热门车源、最新发布、平台优势、如何运作、车主招募、评价、公告、FAQ
- `/bikes` 找车租车：校园筛选、搜索、分类、排序、日期可租筛选、收藏
- `/bikes/:bikeId` 车辆详情：车辆参数、车主认证信息、可租日历、价格、预约
- `/booking/:bikeId` 三步预约：车辆与租期 → 租赁方案 → 确认订单
- `/payment/:orderId`、`/payment/result/:orderId` 模拟支付
- `/account` 个人中心
- `/account/orders` 我的订单
- `/account/orders/:orderId` 订单详情：时间线、取车交接照片、还车交接照片、续租、退款/投诉、完成评价
- `/account/profile`、`/account/favorites`
- `/messages` 消息中心
- `/verification` 学生认证 / 车主认证
- `/support`、`/terms`、`/privacy`

### 车主端

- `/owner` 车主工作台
- `/owner/verification` 车主认证
- `/owner/vehicles` 我的车辆（照片、价格、可租时间、审核状态）
- `/owner/vehicles/new`、`/owner/vehicles/:bikeId` 添加/编辑车辆
- `/owner/listings` 出租管理（上下架）
- `/owner/orders`、`/owner/orders/:orderId` 租赁订单（接受/拒绝、续租、还车确认）
- `/owner/handover` 线下交车与还车（上传交接照片）
- `/owner/earnings` 收益管理（订单金额、平台佣金、车主应收、待结算、已结算、提现）
- `/owner/withdrawals` 提现记录
- `/owner/messages`、`/owner/disputes`（评价与纠纷）

### 校园运营端

- `/ops` 运营工作台
- `/ops/users` 用户管理与学生/车主认证审核
- `/ops/vehicles`、`/ops/listings` 车辆审核与出租管理
- `/ops/orders`、`/ops/orders/:orderId` 本校订单查看
- `/ops/handovers` 交接记录（查看双方上传的交接照片）
- `/ops/complaints` 投诉与纠纷处理（查看证据照片）
- `/ops/refunds` 退款管理（需独立财务权限）
- `/ops/stats` 本校运营统计（财务金额仅对有财务权限者展示）
- `/ops/announcements` 校园公告
- `/ops/logs` 操作日志

### 平台管理端

- `/admin` 平台工作台
- `/admin/campuses`、`/admin/campuses/:campusId` 校园管理与校园佣金比例
- `/admin/operators` 运营人员管理
- `/admin/roles` 角色权限
- `/admin/users`、`/admin/vehicles`、`/admin/orders`
- `/admin/payments` 支付记录
- `/admin/refunds` 退款管理
- `/admin/finance` 佣金与财务（佣金流水、车主结算、提现处理）
- `/admin/settlements` 结算管理
- `/admin/disputes` 纠纷管理
- `/admin/reviews` 订单评价管理
- `/admin/announcements`、`/admin/stats`
- `/admin/rules` 平台规则与全局佣金比例
- `/admin/logs` 操作日志

## 交易与佣金流程

1. 租客必须先通过学生身份认证，选择精确的 30 分钟时间窗口、套餐组合与保险，提交**预约申请**。
2. 预约申请状态为 `PENDING_OWNER_ACCEPTANCE`，不设置 `acceptedAt/paymentDeadline`，不占用车辆时间段；同一时间段允许存在多个未接受申请。
3. 车主接受时必须重新检查精确时间冲突，并一次性写入 `acceptedAt` 与 `paymentDeadline`（接受时间 + 15 分钟），订单进入 `PENDING_PAYMENT` 并锁定时间段。
4. 车主拒绝后订单进入 `REJECTED`，时间段释放，不产生支付记录。
5. 租客只能在支付截止前支付；支付成功后进入 `AWAITING_PICKUP`。支付截止时间到达后订单进入 `PAYMENT_EXPIRED` 并释放时间段。
6. 租客或车主确认线下取车并上传交接照片，订单进入租赁中。
7. 租客提交还车申请并上传照片，车主确认还车后订单完成。
8. 完成时按 `campus.commissionRate`（未配置时使用 `platformRules.commissionRate`）冻结订单佣金，写入 `commissionCents` 与 `ownerReceivableCents`。
9. 同时生成一条待结算记录；管理员确认结算后，车主可基于已结算金额申请提现。
10. 退款审核通过后，订单支付与退款金额、佣金和待结算记录同步调整。

> 新流程状态：`PENDING_OWNER_ACCEPTANCE → PENDING_PAYMENT → AWAITING_PICKUP → IN_USE → RETURN_REQUESTED → COMPLETED`；拒绝为 `REJECTED`，支付超时为 `PAYMENT_EXPIRED`。历史订单继续使用旧状态语义，尤其是 `PENDING_CONFIRMATION`。

## 权限规则

- 租客只能访问自己的订单、认证、收藏和消息。
- 车主只能管理自己的车辆、订单与收益，不能修改支付、退款和结算结果。
- 运营人员只能访问被授权且处于启用状态的校园；账号未绑定校园时无法进入运营端。
- 退款、提现、结算等财务操作需要独立财务权限；普通订单权限不会自动获得资金操作权限。
- 超级管理员拥有全平台权限。
- 车主认证、车辆审核、投诉/退款/提现/结算等操作会写入操作日志。
- 所有权限校验在页面路由和业务方法中同时执行。

## 本地数据与演示边界

- 主状态：`localStorage['greenride.state.v2']`（数据结构 version 2；旧 version 1 会在加载时迁移）
- 迁移备份：`localStorage['greenride.state.v1.backup']`（首次迁移写入，之后不覆盖）
- 迁移或数据结构校验失败时进入只读演示模式：所有持久化写入被统一拦截，页面显示只读提示；修复本地数据后刷新可重新判定。
- 预约草稿：`sessionStorage['ebike.bookingDraft.v1.<bikeId>']`
- 支付、退款、提现、结算均为本地模拟，不产生真实资金流水。
- 交接与投诉照片以 Data URL 保存在本地订单/投诉记录中，正式版本需接入文件存储。
- 实名认证、短信、定位、真实合同为后续接入项。
- 数据只存在当前浏览器，不支持跨设备同步；个人资料页可重置演示数据。
- **并发限制**：localStorage 无法提供多用户、多浏览器或多设备之间的原子事务、唯一锁或服务端时间。前端冲突检查只保证当前浏览器状态下的业务校验，不代表生产级并发安全。生产环境必须由后端事务/唯一约束完成接受时的原子冲突检查、时间段锁定、支付幂等和可靠的支付超时任务。
