import { lazy, Suspense, useLayoutEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import DashboardLayout from "../components/layout/DashboardLayout";
import ProtectedRoute from "../components/common/ProtectedRoute";
import { PageLoader } from "../components/layout/PageLoader";
import { useAuth } from "../context/useAuth";

const HomePage = lazy(() => import("../pages/HomePage"));
const EventsPage = lazy(() => import("../pages/events/EventsPage"));
const EventDetailsPage = lazy(() => import("../pages/events/EventDetailsPage"));
const CategoriesPage = lazy(() => import("../pages/events/CategoriesPage"));
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("../pages/auth/RegisterPage"));
const VerifyEmailPage = lazy(() => import("../pages/auth/VerifyEmailPage"));
const ForgotPasswordPage = lazy(() => import("../pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("../pages/auth/ResetPasswordPage"));
const PaymentCallbackPage = lazy(() => import("../pages/auth/PaymentCallbackPage"));
const CheckoutPage = lazy(() => import("../pages/CheckoutPage"));
const DashboardPage = lazy(() => import("../pages/DashboardPage"));
const PremiumPage = lazy(() => import("../pages/PremiumPage"));
const AiConciergePage = lazy(() => import("../pages/AiConciergePage"));
const SubscriptionCallbackPage = lazy(() => import("../pages/SubscriptionCallbackPage"));
const SavedEventsPage = lazy(() => import("../pages/SavedEventsPage"));
const ProfilePage = lazy(() => import("../pages/ProfilePage"));
const SettingsPage = lazy(() => import("../pages/SettingsPage"));
const MyTicketsPage = lazy(() => import("../pages/attendee/MyTicketsPage"));
const OrdersPage = lazy(() => import("../pages/OrdersPage"));
const OrderDetailPage = lazy(() => import("../pages/OrderDetailPage"));
const NotificationsPage = lazy(() => import("../pages/NotificationsPage"));
const WaitlistPage = lazy(() => import("../pages/WaitlistPage"));
const OrganiserApplyPage = lazy(() => import("../pages/organiser/OrganiserApplyPage"));
const OrganiserPage = lazy(() => import("../pages/organiser/OrganiserPage"));
const AdminPage = lazy(() => import("../pages/admin/AdminPage"));
const CommunityPage = lazy(() => import("../pages/community/CommunityPage"));
const CommunityDetailPage = lazy(() => import("../pages/community/CommunityDetailPage"));
const CrewPage = lazy(() => import("../pages/crew/CrewPage"));
const AgentsPage = lazy(() => import("../pages/agents/AgentsPage"));
const AboutPage = lazy(() => import("../pages/AboutPage"));
const ContactPage = lazy(() => import("../pages/ContactPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));

function ScrollToTop() {
  const { pathname, search } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search]);

  return null;
}

function DashboardEntry() {
  const { user } = useAuth();
  return user?.role === "admin"
    ? <Navigate to="/admin" replace />
    : <DashboardPage />;
}

export default function AppRouter() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader label="Loading GateTix page…" />}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="dashboard" element={<DashboardEntry />} />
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
      </Suspense>
    </>
  );
}
