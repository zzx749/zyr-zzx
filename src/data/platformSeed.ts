import type {
  Announcement,
  AuditLog,
  BikeModel,
  Campus,
  Complaint,
  PlatformMessage,
  PlatformRules,
  RefundRequest,
  Settlement,
  User,
  Withdrawal,
} from '@/domain/types'

const approved = {
  status: 'APPROVED' as const,
  campusId: 'campus-main',
  submittedAt: '2026-01-02T09:00:00+08:00',
  reviewedAt: '2026-01-03T09:00:00+08:00',
}

export const campuses: Campus[] = [
  {
    id: 'campus-main',
    name: '东湖大学',
    shortName: '东湖',
    city: '上海',
    address: '东湖路 100 号',
    status: 'ACTIVE',
    commissionRate: 0.1,
    createdAt: '2026-01-01T09:00:00+08:00',
  },
  {
    id: 'campus-east',
    name: '南山大学',
    shortName: '南山',
    city: '上海',
    address: '南山路 200 号',
    status: 'ACTIVE',
    commissionRate: 0.12,
    createdAt: '2026-01-01T09:00:00+08:00',
  },
  {
    id: 'campus-west',
    name: '滨江大学',
    shortName: '滨江',
    city: '上海',
    address: '滨江大道 300 号',
    status: 'DISABLED',
    commissionRate: 0.1,
    createdAt: '2026-01-01T09:00:00+08:00',
  },
]

export const platformRules: PlatformRules = {
  commissionRate: 0.1,
  cancellationBeforePickup: '取车前可取消；已支付订单模拟全额退款，押金同步退还。',
  depositRule: '押金按车型单独展示，还车或取消后模拟退还，不参与优惠抵扣。',
  refundRule: '退款由运营或管理员审核，演示环境不产生真实资金流水。',
  vehiclePublishRule: '车辆需提交品牌、型号、续航、电池、照片与合规证明，审核通过后可发布。',
  userVerificationRule: '学生认证与车主认证由所属校园运营人员审核。',
}

export const staffUsers: User[] = [
  {
    id: 'user-admin',
    name: '平台管理员',
    phone: '13900000000',
    email: 'admin@greenride.local',
    passwordHash:
      '13819c07879ebec13e85739a7058fac70b67a3adb19f471817b7862143d79401',
    passwordSalt: 'greenride-admin-salt',
    createdAt: '2026-01-01T09:00:00+08:00',
    roles: ['ADMIN'],
    activeIdentity: 'TENANT',
    studentVerification: approved,
    ownerVerification: approved,
    status: 'ACTIVE',
    permissions: ['*'],
  },
  {
    id: 'user-ops-main',
    name: '东湖运营员',
    phone: '13900000001',
    email: 'ops-main@greenride.local',
    passwordHash:
      '1f102095411ed9eca50566a6b59bc7ebf530bdd125c8a0e48a3ade36ae36cef5',
    passwordSalt: 'greenride-ops1-salt',
    createdAt: '2026-01-01T09:00:00+08:00',
    roles: ['OPERATOR'],
    activeIdentity: 'TENANT',
    campusId: 'campus-main',
    studentVerification: approved,
    ownerVerification: approved,
    status: 'ACTIVE',
    permissions: ['users', 'vehicles', 'orders', 'complaints', 'announcements'],
  },
  {
    id: 'user-ops-east',
    name: '南山运营员',
    phone: '13900000002',
    email: 'ops-east@greenride.local',
    passwordHash:
      'cb157f7ee4059fc198d9702868627769b2087b4d2bf87d00c27fd267d0125358',
    passwordSalt: 'greenride-ops2-salt',
    createdAt: '2026-01-01T09:00:00+08:00',
    roles: ['OPERATOR'],
    activeIdentity: 'TENANT',
    campusId: 'campus-east',
    studentVerification: {
      ...approved,
      campusId: 'campus-east',
    },
    ownerVerification: {
      ...approved,
      campusId: 'campus-east',
    },
    status: 'ACTIVE',
    permissions: ['users', 'vehicles', 'orders', 'complaints', 'refunds', 'announcements'],
  },
]

export const pendingUser: User = {
  id: 'user-pending',
  name: '待审核同学',
  phone: '13800138001',
  email: 'pending@greenride.local',
  passwordHash:
    '5e1d9083b38b2de820ee23dd6c8d00d6b03614f0fc693a872057bb1942c90079',
  passwordSalt: 'greenride-demo-salt',
  createdAt: '2026-11-20T09:00:00+08:00',
  roles: ['TENANT'],
  activeIdentity: 'TENANT',
  campusId: 'campus-main',
  studentVerification: {
    status: 'PENDING',
    studentNo: '20261234',
    campusId: 'campus-main',
    submittedAt: '2026-11-30T10:00:00+08:00',
  },
  ownerVerification: {
    status: 'PENDING',
    campusId: 'campus-main',
    submittedAt: '2026-11-30T10:00:00+08:00',
  },
  status: 'ACTIVE',
  permissions: [],
}

export const pendingVehicle: BikeModel = {
  id: 'bike-pending-1',
  name: '待审核 · 轻骑 S3',
  brand: '个人车主',
  modelCode: 'S3',
  category: 'FOLDING',
  coverImage: '/images/bike-placeholder.svg',
  images: ['/images/bike-placeholder.svg'],
  description: '车主提交待审核的校园折叠车。',
  rangeKm: 50,
  batteryCapacity: '48V / 16Ah',
  topSpeedKmh: 25,
  pricing: {
    dailyCents: 4800,
    weeklyCents: 27000,
    monthlyCents: 72000,
    depositCents: 60000,
    insuranceDailyCents: 500,
  },
  specs: {
    motorW: 350,
    weightKg: 17,
    maxLoadKg: 100,
    brake: '前后碟刹',
    tire: '20 英寸折叠胎',
    display: 'LCD 仪表',
    connectivity: '蓝牙 App',
    ipRating: 'IPX4',
  },
  highlights: ['50km 续航', '折叠车架', '校园取还'],
  colors: ['雾白'],
  rating: 5,
  reviewCount: 0,
  status: 'ACTIVE',
  sortOrder: 9,
  ownerId: 'user-demo',
  campusId: 'campus-main',
  listingStatus: 'PENDING_REVIEW',
  minRentalDays: 1,
  maxRentalDays: 90,
}

export function createComplaints(now: Date): Complaint[] {
  const at = now.toISOString()
  return [
    {
      id: 'complaint-1',
      orderId: 'seed-order-6',
      userId: 'user-demo',
      ownerId: 'user-demo',
      campusId: 'campus-main',
      subject: '车辆电量与描述不符',
      description: '取车时电量只有一半，希望核实车辆检查记录。',
      evidence: [],
      status: 'PENDING',
      createdAt: at,
    },
    {
      id: 'complaint-2',
      orderId: 'seed-order-5',
      userId: 'user-demo',
      ownerId: 'user-demo',
      campusId: 'campus-main',
      subject: '还车时发现轻微划痕',
      description: '已上传照片，希望与车主确认责任。',
      evidence: [],
      status: 'RESOLVED',
      createdAt: '2026-11-20T10:00:00+08:00',
      resolution: '双方协商完成，车辆正常归还。',
      resolvedAt: '2026-11-21T15:00:00+08:00',
    },
  ]
}

export function createRefunds(now: Date): RefundRequest[] {
  return [
    {
      id: 'refund-1',
      orderId: 'seed-order-5',
      userId: 'user-demo',
      campusId: 'campus-main',
      amountCents: 68500,
      reason: '行程调整，取消已支付订单',
      status: 'PENDING',
      createdAt: now.toISOString(),
    },
  ]
}

export function createWithdrawals(now: Date): Withdrawal[] {
  return [
    {
      id: 'withdrawal-1',
      ownerId: 'user-demo',
      campusId: 'campus-main',
      amountCents: 12000,
      status: 'PENDING',
      requestedAt: now.toISOString(),
    },
    {
      id: 'withdrawal-2',
      ownerId: 'user-demo',
      campusId: 'campus-main',
      amountCents: 8000,
      status: 'PAID',
      requestedAt: '2026-11-01T10:00:00+08:00',
      processedAt: '2026-11-03T10:00:00+08:00',
    },
  ]
}

export function createSettlements(now: Date): Settlement[] {
  return [
    {
      id: 'settlement-1',
      ownerId: 'user-demo',
      campusId: 'campus-main',
      orderId: 'seed-order-2',
      amountCents: 27720,
      commissionCents: 3780,
      status: 'PENDING',
      period: '2026-12',
      createdAt: now.toISOString(),
    },
    {
      id: 'settlement-2',
      ownerId: 'user-demo',
      campusId: 'campus-main',
      amountCents: 98000,
      commissionCents: 9800,
      status: 'SETTLED',
      period: '2026-11',
      createdAt: '2026-11-01T10:00:00+08:00',
      settledAt: '2026-11-05T10:00:00+08:00',
    },
  ]
}

export function createAnnouncements(now: Date): Announcement[] {
  return [
    {
      id: 'announcement-1',
      title: '东湖大学校园租赁服务上线',
      content: '东湖大学校园内已开放电动车租赁，支持日租、周租与月租。',
      campusId: 'campus-main',
      audience: 'ALL',
      createdAt: now.toISOString(),
      createdBy: 'user-admin',
    },
    {
      id: 'announcement-2',
      title: '车辆审核时间调整',
      content: '工作日车辆审核将在 24 小时内完成，请车主提交清晰照片与合规证明。',
      campusId: 'campus-main',
      audience: 'OWNER',
      createdAt: '2026-11-28T09:00:00+08:00',
      createdBy: 'user-ops-main',
    },
  ]
}

export function createAuditLogs(now: Date): AuditLog[] {
  return [
    {
      id: 'audit-1',
      actorId: 'user-ops-main',
      actorName: '东湖运营员',
      action: '审核车辆',
      targetType: 'vehicle',
      targetId: 'bike-c1',
      detail: '通过车辆资料审核',
      campusId: 'campus-main',
      createdAt: now.toISOString(),
    },
    {
      id: 'audit-2',
      actorId: 'user-admin',
      actorName: '平台管理员',
      action: '更新平台规则',
      targetType: 'rules',
      targetId: 'platform',
      detail: '调整平台佣金比例',
      createdAt: '2026-11-30T10:00:00+08:00',
    },
    {
      id: 'audit-3',
      actorId: 'user-ops-main',
      actorName: '东湖运营员',
      action: '处理投诉',
      targetType: 'complaint',
      targetId: 'complaint-2',
      detail: '投诉已协商解决',
      campusId: 'campus-main',
      createdAt: '2026-11-21T15:00:00+08:00',
    },
  ]
}

export function createMessages(now: Date): PlatformMessage[] {
  const at = now.toISOString()
  return [
    {
      id: 'message-1',
      userId: 'user-demo',
      title: '欢迎使用绿行校园租赁',
      content: '完成学生认证后，可以预约所属校园的车辆。',
      type: 'SYSTEM',
      read: false,
      createdAt: at,
    },
    {
      id: 'message-2',
      userId: 'user-demo',
      title: '车主认证已通过',
      content: '你现在可以切换到车主身份，发布车辆并管理出租订单。',
      type: 'OWNER',
      read: false,
      createdAt: '2026-11-28T10:00:00+08:00',
      link: '/owner',
    },
    {
      id: 'message-3',
      userId: 'user-demo',
      title: '订单待支付提醒',
      content: '你有订单等待支付，请在 15 分钟内完成模拟支付。',
      type: 'PAYMENT',
      read: true,
      createdAt: '2026-11-30T10:00:00+08:00',
      link: '/account/orders',
    },
  ]
}
