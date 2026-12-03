import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProviders } from './providers'
import { SiteLayout } from './SiteLayout'
import { RequireAuth } from '@/components/auth/RequireAuth'
import { RequireOwner, RequirePermission, RequireStaff } from '@/components/auth/RequireStaff'
import { AccountLayout } from '@/components/layout/AccountLayout'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { OpsLayout } from '@/components/layout/OpsLayout'
import { OwnerLayout } from '@/components/layout/OwnerLayout'
import { AccountHomePage } from '@/pages/AccountHomePage'
import { AdminCampusDetailPage } from '@/pages/admin/AdminCampusDetailPage'
import { AdminCampusesPage } from '@/pages/admin/AdminCampusesPage'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { AdminFinancePage } from '@/pages/admin/AdminFinancePage'
import { AdminOperatorsPage } from '@/pages/admin/AdminOperatorsPage'
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage'
import { AdminReviewsPage } from '@/pages/admin/AdminReviewsPage'
import { AdminRolesPage } from '@/pages/admin/AdminRolesPage'
import { AdminRulesPage } from '@/pages/admin/AdminRulesPage'
import { BikeDetailPage } from '@/pages/BikeDetailPage'
import { BikesPage } from '@/pages/BikesPage'
import { BookingPage } from '@/pages/BookingPage'
import { FavoritesPage } from '@/pages/FavoritesPage'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { MessagesPage } from '@/pages/MessagesPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OpsAnnouncementsPage } from '@/pages/ops/OpsAnnouncementsPage'
import { OpsComplaintsPage, OpsRefundsPage } from '@/pages/ops/OpsCasesPages'
import { OpsDashboardPage } from '@/pages/ops/OpsDashboardPage'
import { OpsHandoversPage } from '@/pages/ops/OpsHandoversPage'
import { OpsLogsPage } from '@/pages/ops/OpsLogsPage'
import { OpsOrderDetailPage } from '@/pages/ops/OpsOrderDetailPage'
import { OpsOrdersPage } from '@/pages/ops/OpsOrdersPage'
import { OpsStatsPage } from '@/pages/ops/OpsStatsPage'
import { OpsUsersPage } from '@/pages/ops/OpsUsersPage'
import { OpsVehiclesPage } from '@/pages/ops/OpsVehiclesPage'
import { OrderDetailPage } from '@/pages/OrderDetailPage'
import { OrdersPage } from '@/pages/OrdersPage'
import { OwnerDashboardPage } from '@/pages/owner/OwnerDashboardPage'
import { OwnerDisputesPage } from '@/pages/owner/OwnerDisputesPage'
import { OwnerEarningsPage } from '@/pages/owner/OwnerEarningsPage'
import { OwnerHandoverPage } from '@/pages/owner/OwnerHandoverPage'
import { OwnerListingsPage } from '@/pages/owner/OwnerListingsPage'
import { OwnerOrderDetailPage } from '@/pages/owner/OwnerOrderDetailPage'
import { OwnerOrdersPage } from '@/pages/owner/OwnerOrdersPage'
import { OwnerVehicleFormPage } from '@/pages/owner/OwnerVehicleFormPage'
import { OwnerVehiclesPage } from '@/pages/owner/OwnerVehiclesPage'
import { OwnerVerificationPage } from '@/pages/owner/OwnerVerificationPage'
import { PaymentPage } from '@/pages/PaymentPage'
import { PaymentResultPage } from '@/pages/PaymentResultPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { RegisterPage } from '@/pages/RegisterPage'
import { StaffLoginPage } from '@/pages/StaffLoginPage'
import { SupportPage } from '@/pages/SupportPage'
import { SystemHomePage } from '@/pages/SystemHomePage'
import { TermsPage } from '@/pages/TermsPage'
import { VerificationPage } from '@/pages/VerificationPage'

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route element={<SiteLayout />}>
            <Route path="bikes" element={<BikesPage />} />
            <Route path="bikes/:bikeId" element={<BikeDetailPage />} />
            <Route path="booking/:bikeId" element={<BookingPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />

            <Route element={<RequireAuth />}>
              <Route path="app" element={<SystemHomePage />} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="verification" element={<VerificationPage />} />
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

          <Route element={<RequireAuth />}>
            <Route path="owner" element={<OwnerLayout />}>
              <Route index element={<OwnerDashboardPage />} />
              <Route path="verification" element={<OwnerVerificationPage />} />
              <Route element={<RequireOwner />}>
                <Route path="vehicles" element={<OwnerVehiclesPage />} />
                <Route path="vehicles/new" element={<OwnerVehicleFormPage />} />
                <Route path="vehicles/:bikeId" element={<OwnerVehicleFormPage />} />
                <Route path="listings" element={<OwnerListingsPage />} />
                <Route path="orders" element={<OwnerOrdersPage />} />
                <Route path="orders/:orderId" element={<OwnerOrderDetailPage />} />
                <Route path="handover" element={<OwnerHandoverPage />} />
                <Route path="earnings" element={<OwnerEarningsPage />} />
                <Route path="withdrawals" element={<OwnerEarningsPage />} />
                <Route path="messages" element={<MessagesPage embedded />} />
                <Route path="disputes" element={<OwnerDisputesPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="management/login" element={<StaffLoginPage />} />
          <Route path="ops/login" element={<Navigate to="/management/login" replace />} />
          <Route element={<RequireStaff portal="ops" />}>
            <Route path="ops" element={<OpsLayout />}>
              <Route index element={<OpsDashboardPage />} />
              <Route element={<RequirePermission permission="users" />}>
                <Route path="users" element={<OpsUsersPage />} />
              </Route>
              <Route element={<RequirePermission permission="vehicles" />}>
                <Route path="vehicles" element={<OpsVehiclesPage />} />
                <Route path="listings" element={<OpsVehiclesPage listingOnly />} />
              </Route>
              <Route element={<RequirePermission permission="orders" />}>
                <Route path="orders" element={<OpsOrdersPage />} />
                <Route path="orders/:orderId" element={<OpsOrderDetailPage />} />
                <Route path="handovers" element={<OpsHandoversPage />} />
              </Route>
              <Route element={<RequirePermission permission="complaints" />}>
                <Route path="complaints" element={<OpsComplaintsPage />} />
              </Route>
              <Route element={<RequirePermission permission="refunds" />}>
                <Route path="refunds" element={<OpsRefundsPage />} />
              </Route>
              <Route path="stats" element={<OpsStatsPage />} />
              <Route element={<RequirePermission permission="announcements" />}>
                <Route path="announcements" element={<OpsAnnouncementsPage />} />
              </Route>
              <Route path="logs" element={<OpsLogsPage />} />
            </Route>
          </Route>

          <Route path="admin/login" element={<Navigate to="/management/login" replace />} />
          <Route element={<RequireStaff portal="admin" />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="campuses" element={<AdminCampusesPage />} />
              <Route path="campuses/:campusId" element={<AdminCampusDetailPage />} />
              <Route path="operators" element={<AdminOperatorsPage />} />
              <Route path="roles" element={<AdminRolesPage />} />
              <Route path="users" element={<OpsUsersPage />} />
              <Route path="vehicles" element={<OpsVehiclesPage />} />
              <Route path="orders" element={<OpsOrdersPage />} />
              <Route path="orders/:orderId" element={<OpsOrderDetailPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="refunds" element={<OpsRefundsPage />} />
              <Route path="finance" element={<AdminFinancePage />} />
              <Route path="commissions" element={<AdminFinancePage />} />
              <Route path="settlements" element={<AdminFinancePage />} />
              <Route path="disputes" element={<OpsComplaintsPage />} />
              <Route path="reviews" element={<AdminReviewsPage />} />
              <Route path="announcements" element={<OpsAnnouncementsPage />} />
              <Route path="stats" element={<OpsStatsPage />} />
              <Route path="rules" element={<AdminRulesPage />} />
              <Route path="logs" element={<OpsLogsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AppProviders>
  )
}
