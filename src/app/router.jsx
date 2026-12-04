import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import DashboardLayout from "../components/layout/DashboardLayout";
import ProtectedRoute from "../components/common/ProtectedRoute";
import HomePage from "../pages/HomePage";
import EventsPage from "../pages/events/EventsPage";
import EventDetailsPage from "../pages/events/EventDetailsPage";
import CategoriesPage from "../pages/events/CategoriesPage";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import VerifyEmailPage from "../pages/auth/VerifyEmailPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "../pages/auth/ResetPasswordPage";
import PaymentCallbackPage from "../pages/auth/PaymentCallbackPage";
import CheckoutPage from "../pages/CheckoutPage";
import DashboardPage from "../pages/DashboardPage";
import PremiumPage from "../pages/PremiumPage";
import AiConciergePage from "../pages/AiConciergePage";
import SubscriptionCallbackPage from "../pages/SubscriptionCallbackPage";
import SavedEventsPage from "../pages/SavedEventsPage";
import ProfilePage from "../pages/ProfilePage";
import SettingsPage from "../pages/SettingsPage";
import MyTicketsPage from "../pages/attendee/MyTicketsPage";
import OrdersPage from "../pages/OrdersPage";
import OrderDetailPage from "../pages/OrderDetailPage";
import NotificationsPage from "../pages/NotificationsPage";
import WaitlistPage from "../pages/WaitlistPage";
import OrganiserApplyPage from "../pages/organiser/OrganiserApplyPage";
import OrganiserPage from "../pages/organiser/OrganiserPage";
import AdminPage from "../pages/admin/AdminPage";
import CommunityPage from "../pages/community/CommunityPage";
import CommunityDetailPage from "../pages/community/CommunityDetailPage";
import CrewPage from "../pages/crew/CrewPage";
import AgentsPage from "../pages/agents/AgentsPage";
import AboutPage from "../pages/AboutPage";
import ContactPage from "../pages/ContactPage";
import NotFoundPage from "../pages/NotFoundPage";

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="premium" element={<PremiumPage />} />
          <Route path="ai-concierge" element={<AiConciergePage />} />
          <Route path="saved-events" element={<SavedEventsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="events/:eventId" element={<EventDetailsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />

        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="payment/callback" element={<PaymentCallbackPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="premium/callback" element={<SubscriptionCallbackPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="organiser/apply" element={<OrganiserApplyPage />} />
          <Route path="my-tickets" element={<MyTicketsPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:orderId" element={<OrderDetailPage />} />
          <Route path="checkout/:orderId" element={<CheckoutPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="waitlist" element={<WaitlistPage />} />
          <Route path="community" element={<CommunityPage />} />
          <Route path="community/:communityId" element={<CommunityDetailPage />} />
          <Route path="crew" element={<CrewPage />} />
          <Route path="crew/:eventId" element={<CrewPage />} />
          <Route path="agents" element={<AgentsPage />} />
        </Route>

        <Route element={<ProtectedRoute roles={["organiser", "admin"]} />}>
          <Route path="organiser" element={<OrganiserPage />} />
        </Route>

        <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route path="admin" element={<AdminPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/home" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
