import {
  BarChart3,
  Bike,
  Camera,
  ClipboardList,
  FileClock,
  LayoutDashboard,
  Megaphone,
  MessageSquareWarning,
  ReceiptText,
  Tag,
  Users,
} from 'lucide-react'
import { PortalLayout, type PortalNavItem } from '@/components/portal/PortalLayout'

const nav: PortalNavItem[] = [
  { to: '/ops', label: '运营工作台', icon: <LayoutDashboard size={16} />, end: true, group: '概览' },
  { to: '/ops/users', label: '用户管理', icon: <Users size={16} />, permission: 'users', group: '审核' },
  { to: '/ops/vehicles', label: '车辆管理', icon: <Bike size={16} />, permission: 'vehicles', group: '审核' },
  { to: '/ops/listings', label: '出租管理', icon: <Tag size={16} />, permission: 'vehicles', group: '审核' },
  { to: '/ops/orders', label: '订单管理', icon: <ClipboardList size={16} />, permission: 'orders', group: '履约' },
  { to: '/ops/handovers', label: '交接记录', icon: <Camera size={16} />, permission: 'orders', group: '履约' },
  { to: '/ops/complaints', label: '投诉管理', icon: <MessageSquareWarning size={16} />, permission: 'complaints', group: '纠纷与资金' },
  { to: '/ops/refunds', label: '退款管理', icon: <ReceiptText size={16} />, permission: 'refunds', group: '纠纷与资金' },
  { to: '/ops/stats', label: '运营统计', icon: <BarChart3 size={16} />, group: '运营' },
  { to: '/ops/announcements', label: '消息管理', icon: <Megaphone size={16} />, permission: 'announcements', group: '运营' },
  { to: '/ops/logs', label: '操作日志', icon: <FileClock size={16} />, group: '运营' },
]

export function OpsLayout() {
  return (
    <PortalLayout
      portal="ops"
      title="校园运营"
      subtitle="授权校园运营工作台"
      nav={nav}
    />
  )
}
