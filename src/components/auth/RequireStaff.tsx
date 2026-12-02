import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { EmptyState } from '@/components/ui/EmptyState'
import { ButtonLink } from '@/components/ui/Button'
import { useAppData } from '@/features/appData/AppDataContext'

export function RequireStaff({ portal }: { portal: 'ops' | 'admin' }) {
  const { currentUser } = useAppData()
  const location = useLocation()

  if (!currentUser) {
    const login = portal === 'admin' ? '/admin/login' : '/ops/login'
    return (
      <Navigate
        to={`${login}?redirect=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    )
  }

  if (portal === 'admin' && !currentUser.roles.includes('ADMIN')) {
    return (
      <div className="mx-auto max-w-xl py-20">
        <EmptyState
          title="没有平台管理权限"
          description="该入口仅限超级管理员访问。"
          action={
            <ButtonLink to="/ops" variant="secondary" size="sm">
              返回运营端
            </ButtonLink>
          }
        />
      </div>
    )
  }

  if (
    portal === 'ops' &&
    !currentUser.roles.includes('OPERATOR') &&
    !currentUser.roles.includes('ADMIN')
  ) {
    return (
      <div className="mx-auto max-w-xl py-20">
        <EmptyState
          title="没有校园运营权限"
          description="请使用校园运营账号登录。"
          action={
            <ButtonLink to="/ops/login" variant="secondary" size="sm">
              运营人员登录
            </ButtonLink>
          }
        />
      </div>
    )
  }

  return <Outlet />
}

export function RequirePermission({ permission }: { permission: string }) {
  const { currentUser, hasPermission } = useAppData()

  if (!currentUser) return <Navigate to="/login" replace />
  if (!hasPermission(permission) && !currentUser.roles.includes('ADMIN')) {
    return (
      <EmptyState
        title="没有该操作权限"
        description="财务与敏感权限由管理员独立配置，不能通过普通运营权限获得。"
        action={
          <ButtonLink to="/ops" variant="secondary" size="sm">
            返回运营工作台
          </ButtonLink>
        }
      />
    )
  }

  return <Outlet />
}
