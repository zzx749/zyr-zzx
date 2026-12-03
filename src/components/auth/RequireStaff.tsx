import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { EmptyState } from '@/components/ui/EmptyState'
import { ButtonLink } from '@/components/ui/Button'
import { useAppData } from '@/features/appData/AppDataContext'

export function RequireStaff({ portal }: { portal: 'ops' | 'admin' }) {
  const { state, currentUser } = useAppData()
  const location = useLocation()

  if (!currentUser) {
    return (
      <Navigate
        to={`/management/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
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
            <ButtonLink to="/management/login" variant="secondary" size="sm">
              管理端登录
            </ButtonLink>
          }
        />
      </div>
    )
  }

  if (portal === 'ops' && !currentUser.roles.includes('ADMIN')) {
    const campus = state.campuses.find((item) => item.id === currentUser.campusId)
    if (!currentUser.campusId || !campus) {
      return (
        <div className="mx-auto max-w-xl py-20">
          <EmptyState
            title="账号未绑定校园"
            description="运营账号必须绑定一个校园后才能访问运营数据，请联系平台管理员。"
          />
        </div>
      )
    }
    if (campus.status !== 'ACTIVE') {
      return (
        <div className="mx-auto max-w-xl py-20">
          <EmptyState
            title="所属校园已停用"
            description="该校园当前处于停用状态，运营数据与操作已暂停。"
          />
        </div>
      )
    }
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

export function RequireOwner() {
  const { currentUser } = useAppData()

  if (!currentUser) return <Navigate to="/login" replace />
  if (
    !currentUser.roles.includes('OWNER') ||
    currentUser.ownerVerification.status !== 'APPROVED'
  ) {
    return <Navigate to="/owner/verification" replace />
  }

  return <Outlet />
}
