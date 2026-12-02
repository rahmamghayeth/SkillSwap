import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import Loader from "../components/common/Loader";
import useAuth from "../hooks/useAuth";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import SignupPage from "../pages/SignupPage";
import SuspendedPage from "../pages/SuspendedPage";
import NotFoundPage from "../pages/NotFoundPage";
import StudentDashboardPage from "../pages/student/DashboardPage";
import ProfilePage from "../pages/student/ProfilePage";
import DiscoveryPage from "../pages/student/DiscoveryPage";
import MySkillsPage from "../pages/student/MySkillsPage";
import SkillFormPage from "../pages/student/SkillFormPage";
import MatchingPage from "../pages/student/MatchingPage";
import ExchangesPage from "../pages/student/ExchangesPage";
import MessagesPage from "../pages/student/MessagesPage";
import AdminDashboardPage from "../pages/admin/DashboardPage";
import UsersPage from "../pages/admin/UsersPage";
import ReportsPage from "../pages/admin/ReportsPage";
import AdminExchangesPage from "../pages/admin/ExchangesPage";
import AdminRoute from "./AdminRoute";
import ProtectedRoute from "./ProtectedRoute";

function GuestRoute() {
  const { status, user } = useAuth();

  if (status === "loading") return <Loader />;
  if (status === "authenticated") return <Navigate to={user?.role === "admin" ? "/admin" : "/app"} replace />;

  return <Outlet />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>
      <Route path="/suspended" element={<SuspendedPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<StudentDashboardPage />} />
        <Route path="/app/profile" element={<ProfilePage />} />
        <Route path="/app/discover" element={<DiscoveryPage />} />
        <Route path="/app/matching" element={<MatchingPage />} />
        <Route path="/app/exchanges" element={<ExchangesPage />} />
        <Route path="/app/messages" element={<MessagesPage />} />
        <Route path="/app/messages/:conversationId" element={<MessagesPage />} />
        <Route path="/app/skills" element={<MySkillsPage />} />
        <Route path="/app/skills/new" element={<SkillFormPage />} />
        <Route path="/app/skills/:id/edit" element={<SkillFormPage />} />
      </Route>
      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/users" element={<UsersPage />} />
        <Route path="/admin/reports" element={<ReportsPage />} />
        <Route path="/admin/exchanges" element={<AdminExchangesPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
