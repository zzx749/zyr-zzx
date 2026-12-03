import type { ReactNode } from 'react'
import { PersistenceNotice } from '@/components/system/PersistenceNotice'
import { ToastProvider } from '@/components/ui/Toast'
import { AppDataProvider } from '@/features/appData/AppDataContext'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AppDataProvider>
        {children}
        <PersistenceNotice />
      </AppDataProvider>
    </ToastProvider>
  )
}
