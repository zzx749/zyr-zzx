import {
  Bell,
  Bike,
  Camera,
  ClipboardList,
  LayoutDashboard,
  MessageSquareWarning,
  PlusCircle,
  ShieldCheck,
  Tag,
  Wallet,
} from 'lucide-react'
import { PortalLayout, type PortalNavItem } from '@/components/portal/PortalLayout'

const nav: PortalNavItem[] = [
  { to: '/owner', label: '车主工作台', icon: <LayoutDashboard size={16} />, end: true, group: '概览' },
  { to: '/owner/verification', label: '车主认证', icon: <ShieldCheck size={16} />, group: '账户' },
  { to: '/owner/vehicles', label: '我的车辆', icon: <Bike size={16} />, group: '车辆' },
  { to: '/owner/vehicles/new', label: '添加车辆', icon: <PlusCircle size={16} />, group: '车辆' },
  { to: '/owner/listings', label: '出租管理', icon: <Tag size={16} />, group: '车辆' },
  { to: '/owner/orders', label: '租赁订单', icon: <ClipboardList size={16} />, group: '订单与交接' },
  { to: '/owner/handover', label: '交车与还车', icon: <Camera size={16} />, group: '订单与交接' },
  { to: '/owner/disputes', label: '评价与纠纷', icon: <MessageSquareWarning size={16} />, group: '订单与交接' },
  { to: '/owner/earnings', label: '收益管理', icon: <Wallet size={16} />, group: '收益' },
  { to: '/owner/withdrawals', label: '提现管理', icon: <Wallet size={16} />, group: '收益' },
  { to: '/owner/messages', label: '消息中心', icon: <Bell size={16} />, group: '消息' },
]

export function OwnerLayout() {
  return (
    <PortalLayout
      portal="owner"
      title="车主中心"
      subtitle="车辆与出租管理"
      nav={nav}
    />
  )
}
