import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppData } from '@/features/appData/AppDataContext'

export function RequireAuth() {
  const { currentUser } = useAppData()
  const location = useLocation()

  if (!currentUser) {
    const redirect = `${location.pathname}${location.search}`
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(redirect)}`}
        replace
      />
    )
  }

  return <Outlet />
}
