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
  Store,
  Users,
} from 'lucide-react'
import { PortalLayout, type PortalNavItem } from '@/components/portal/PortalLayout'

const nav: PortalNavItem[] = [
  { to: '/ops', label: '运营工作台', icon: <LayoutDashboard size={16} />, end: true },
  { to: '/ops/users', label: '用户管理', icon: <Users size={16} />, permission: 'users' },
  { to: '/ops/vehicles', label: '车辆管理', icon: <Bike size={16} />, permission: 'vehicles' },
  { to: '/ops/listings', label: '出租管理', icon: <Store size={16} />, permission: 'vehicles' },
  { to: '/ops/orders', label: '订单管理', icon: <ClipboardList size={16} />, permission: 'orders' },
  { to: '/ops/handovers', label: '交接管理', icon: <Camera size={16} />, permission: 'orders' },
  { to: '/ops/complaints', label: '投诉管理', icon: <MessageSquareWarning size={16} />, permission: 'complaints' },
  { to: '/ops/refunds', label: '退款管理', icon: <ReceiptText size={16} />, permission: 'refunds' },
  { to: '/ops/stats', label: '运营统计', icon: <BarChart3 size={16} /> },
  { to: '/ops/announcements', label: '消息管理', icon: <Megaphone size={16} />, permission: 'announcements' },
  { to: '/ops/logs', label: '操作日志', icon: <FileClock size={16} /> },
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
