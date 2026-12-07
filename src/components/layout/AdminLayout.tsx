import {
  BadgeDollarSign,
  BarChart3,
  Bike,
  Building2,
  ClipboardList,
  FileClock,
  Landmark,
  LayoutDashboard,
  Megaphone,
  MessageSquareWarning,
  ReceiptText,
  Settings2,
  ShieldCheck,
  Star,
  Users,
  WalletCards,
} from 'lucide-react'
import { PortalLayout, type PortalNavItem } from '@/components/portal/PortalLayout'

const nav: PortalNavItem[] = [
  { to: '/admin', label: '平台工作台', icon: <LayoutDashboard size={16} />, end: true, group: '概览' },
  { to: '/admin/campuses', label: '校园管理', icon: <Building2 size={16} />, group: '校园与人员' },
  { to: '/admin/operators', label: '运营人员', icon: <Users size={16} />, group: '校园与人员' },
  { to: '/admin/roles', label: '角色权限', icon: <ShieldCheck size={16} />, group: '校园与人员' },
  { to: '/admin/users', label: '用户管理', icon: <Users size={16} />, group: '业务' },
  { to: '/admin/vehicles', label: '车辆管理', icon: <Bike size={16} />, group: '业务' },
  { to: '/admin/orders', label: '订单管理', icon: <ClipboardList size={16} />, group: '业务' },
  { to: '/admin/payments', label: '支付管理', icon: <WalletCards size={16} />, group: '资金' },
  { to: '/admin/refunds', label: '退款管理', icon: <ReceiptText size={16} />, group: '资金' },
  { to: '/admin/finance', label: '佣金与财务', icon: <BadgeDollarSign size={16} />, group: '资金' },
  { to: '/admin/settlements', label: '结算管理', icon: <Landmark size={16} />, group: '资金' },
  { to: '/admin/disputes', label: '纠纷管理', icon: <MessageSquareWarning size={16} />, group: '内容与风控' },
  { to: '/admin/reviews', label: '评价管理', icon: <Star size={16} />, group: '内容与风控' },
  { to: '/admin/announcements', label: '消息管理', icon: <Megaphone size={16} />, group: '内容与风控' },
  { to: '/admin/rules', label: '平台规则', icon: <Settings2 size={16} />, group: '内容与风控' },
  { to: '/admin/logs', label: '操作日志', icon: <FileClock size={16} />, group: '内容与风控' },
  { to: '/admin/stats', label: '数据统计', icon: <BarChart3 size={16} />, group: '数据' },
]

export function AdminLayout() {
  return (
    <PortalLayout
      portal="admin"
      title="平台管理"
      subtitle="全平台超级管理员"
      nav={nav}
    />
  )
}
