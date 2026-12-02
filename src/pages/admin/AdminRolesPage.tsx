import { PortalPageHeader } from '@/components/portal/PortalPageHeader'
import { Badge } from '@/components/ui/Badge'

const roles = [
  { name: '租客', scope: '本人订单与资料', permissions: ['浏览车辆', '预约租赁', '支付', '还车', '评价', '投诉'] },
  { name: '车主', scope: '本人车辆与订单', permissions: ['发布车辆', '接受订单', '交车', '确认还车', '收益与提现'] },
  { name: '校园运营', scope: '授权校园', permissions: ['用户审核', '车辆审核', '订单查看', '投诉处理', '公告'], finance: '需单独授权' },
  { name: '超级管理员', scope: '全平台', permissions: ['校园', '人员', '权限', '用户', '车辆', '订单', '财务', '规则', '日志'] },
]

export function AdminRolesPage() {
  return (
    <div className="space-y-5">
      <PortalPageHeader
        eyebrow="Roles & permissions"
        title="角色权限管理"
        description="角色采用数据范围 + 操作权限双重控制。财务权限独立，不与订单权限自动绑定。"
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {roles.map((role) => (
          <article key={role.name} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">{role.name}</h2>
                <p className="mt-1 text-xs text-ink-3">数据范围：{role.scope}</p>
              </div>
              <Badge tone="outline">{role.permissions.length} 项权限</Badge>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {role.permissions.map((permission) => (
                <Badge key={permission} tone="brand">{permission}</Badge>
              ))}
            </div>
            {role.finance ? (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-warning">
                财务权限：{role.finance}
              </p>
            ) : null}
          </article>
        ))}
      </div>
      <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5 text-sm leading-7 text-brand-900/75">
        权限判断同时校验角色、校园范围和具体操作权限。运营人员不能操作其他校园，普通运营权限不能处理退款、提现和结算。
      </div>
    </div>
  )
}
