import { Navigate, Outlet, useLocation } from "react-router-dom";
import Loader from "../components/common/Loader";
import useAuth from "../hooks/useAuth";

export default function ProtectedRoute() {
  const { status, suspended } = useAuth();
  const location = useLocation();

  if (status === "loading") return <Loader />;
  if (suspended) return <Navigate to="/suspended" replace />;
  if (status === "anonymous") return <Navigate to="/login" replace state={{ from: location }} />;

  return <Outlet />;
}
