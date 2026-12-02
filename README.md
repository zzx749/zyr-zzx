# 绿行 GreenRide · 校园电动车租赁平台

面向校园场景的多角色电动车租赁平台，包含 **用户端、校园运营端、平台管理端** 三个独立入口。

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

## 三个入口与演示账号

| 端口 | 入口 | 演示账号 |
|---|---|---|
| 用户端 | `/login` | `13800138000 / demo1234` |
| 管理端（统一入口） | `/management/login` | 运营：`13900000001 / operator123`；管理员：`13900000000 / admin1234` |

同一用户账号同时拥有租客与车主身份：

- 租客：浏览车辆、预约、支付、取还车、消息、认证、收藏。
- 车主：车辆管理、出租管理、租赁订单、交接、收益与提现。
- 用户端顶部提供“切换车主 / 切换租客”入口。

登录管理端后根据账号角色自动进入：

- 校园运营人员：`/ops` 校园运营工作台。
- 平台超级管理员：`/admin` 平台管理工作台。

其他演示账号：

- 南山大学运营员：`13900000002 / operator123`（含退款财务权限）
- 待审核用户：`13800138001 / demo1234`

`/ops/login` 和 `/admin/login` 会重定向到统一管理端登录页。

## 页面结构

### 用户端

- `/` 首页：校园选择、推荐车辆、流程、优势、取车点、公告、评价、FAQ
- `/bikes` 找车租车：校园筛选、搜索、分类、排序、可租筛选、收藏
- `/bikes/:bikeId` 车辆详情：车辆参数、车主信息、可租日历、门店、预约
- `/booking/:bikeId` 三步预约：车辆门店 → 租赁方案 → 确认订单
- `/payment/:orderId` 模拟支付
- `/payment/result/:orderId` 支付结果
- `/account` 个人中心
- `/account/orders` 我的订单（含待确认、待支付、待取车、租赁中、待还车、已完成、已取消）
- `/account/orders/:orderId` 订单详情：时间线、取消、续租、还车申请、退款/投诉
- `/account/profile` 个人资料
- `/account/favorites` 我的收藏
- `/messages` 消息中心
- `/verification` 学生认证 / 车主认证
- `/support` 帮助中心
- `/terms`、`/privacy`

### 车主端

- `/owner` 车主工作台
- `/owner/verification` 车主认证
- `/owner/vehicles` 我的车辆
- `/owner/vehicles/new` 添加车辆
- `/owner/vehicles/:bikeId` 编辑车辆
- `/owner/listings` 出租管理
- `/owner/orders` 租赁订单
- `/owner/orders/:orderId` 订单详情
- `/owner/handover` 交车与还车
- `/owner/earnings` 收益管理
- `/owner/withdrawals` 提现管理
- `/owner/messages` 消息中心
- `/owner/disputes` 评价与纠纷

### 校园运营端

- `/ops` 运营工作台
- `/ops/users` 用户管理与认证审核
- `/ops/vehicles` 车辆审核
- `/ops/listings` 出租管理
- `/ops/orders` 订单管理
- `/ops/orders/:orderId` 订单详情
- `/ops/handovers` 交接管理
- `/ops/complaints` 投诉管理
- `/ops/refunds` 退款管理（需独立财务权限）
- `/ops/stats` 运营统计
- `/ops/announcements` 消息/公告管理
- `/ops/logs` 操作日志

### 平台管理端

- `/admin` 平台工作台
- `/admin/campuses` 校园管理，`/admin/campuses/:campusId` 校园详情
- `/admin/operators` 运营人员管理
- `/admin/roles` 角色权限
- `/admin/users`、`/admin/vehicles`、`/admin/orders`
- `/admin/payments`、`/admin/refunds`
- `/admin/finance`、`/admin/commissions`、`/admin/settlements`
- `/admin/disputes`、`/admin/reviews`
- `/admin/announcements`、`/admin/stats`
- `/admin/rules`、`/admin/logs`

## 权限规则

- 租客只能访问自己的订单、认证、收藏和消息。
- 车主只能管理自己的车辆与订单，不能修改支付、退款和结算结果。
- 运营人员只能访问被授权校园的数据；路由和页面查询同时校验校园范围。
- 退款、提现、结算等财务操作使用独立权限；普通运营权限不会自动获得财务权限。
- 超级管理员拥有全平台权限。
- 关键审核、车辆、投诉、退款、提现、结算操作会写入操作日志。

## 核心业务流程

### 租客

注册/登录 → 学生认证 → 选择校园 → 找车 → 车辆详情 → 预约 → 支付 → 待车主确认 → 待取车 → 确认取车 → 租赁中 → 续租/还车申请 → 车主确认还车 → 已完成。

### 车主

登录 → 切换车主 → 车主认证 → 添加车辆 → 提交审核 → 运营审核 → 上架/下架 → 接受订单 → 交车 → 审核续租 → 确认还车 → 收益 → 提现。

### 运营

登录 → 工作台 → 审核学生/车主认证 → 审核车辆 → 查看本校订单 → 处理投诉/退款 → 查看统计与日志。

### 管理

登录 → 平台数据 → 校园管理 → 运营人员与权限 → 用户/车辆/订单 → 财务与结算 → 平台规则与日志。

## 本地数据

- 主状态：`localStorage['greenride.state.v2']`
- 预约草稿：`sessionStorage['ebike.bookingDraft.v1.<bikeId>']`
- 单浏览器演示，不具备真实多用户并发、生产级账户安全或真实资金能力。
- 清除站点数据，或在个人资料中重置演示数据，可恢复初始状态。
- 车型图片仍为统一 SVG 占位示意图，上线前需替换为可商用实拍图。

## 当前演示边界

- 支付、退款、提现、结算均为本地模拟，不产生真实资金流水。
- 交接照片上传为演示入口，正式版本需接入文件存储。
- 实名认证、短信、定位、真实合同与评价审核为后续接入项。
- 数据只存在当前浏览器，不支持跨设备同步。
