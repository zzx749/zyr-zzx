import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppProviders } from './providers'
import { SiteLayout } from './SiteLayout'
import { RequireAuth } from '@/components/auth/RequireAuth'
import { AccountLayout } from '@/components/layout/AccountLayout'
import { AccountHomePage } from '@/pages/AccountHomePage'
import { BikeDetailPage } from '@/pages/BikeDetailPage'
import { BikesPage } from '@/pages/BikesPage'
import { BookingPage } from '@/pages/BookingPage'
import { CouponsPage } from '@/pages/CouponsPage'
import { DemoStorePage } from '@/pages/DemoStorePage'
import { FavoritesPage } from '@/pages/FavoritesPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OrderDetailPage } from '@/pages/OrderDetailPage'
import { OrdersPage } from '@/pages/OrdersPage'
import { PaymentPage } from '@/pages/PaymentPage'
import { PaymentResultPage } from '@/pages/PaymentResultPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { RegisterPage } from '@/pages/RegisterPage'
import { StoresPage } from '@/pages/StoresPage'
import { SupportPage } from '@/pages/SupportPage'
import { TermsPage } from '@/pages/TermsPage'

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="bikes" element={<BikesPage />} />
            <Route path="bikes/:bikeId" element={<BikeDetailPage />} />
            <Route path="stores" element={<StoresPage />} />
            <Route path="coupons" element={<CouponsPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="booking/:bikeId" element={<BookingPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="demo/store" element={<DemoStorePage />} />

            <Route element={<RequireAuth />}>
              <Route path="payment/result/:orderId" element={<PaymentResultPage />} />
              <Route path="payment/:orderId" element={<PaymentPage />} />
              <Route path="account" element={<AccountLayout />}>
                <Route index element={<AccountHomePage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="orders/:orderId" element={<OrderDetailPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="favorites" element={<FavoritesPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProviders>
  )
}
