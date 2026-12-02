import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import AppRoutes from "./routes/AppRoutes";
import { useLocation } from "react-router-dom";
import ErrorBoundary from "./components/common/ErrorBoundary";
import usePageTitle from "./hooks/usePageTitle";

function pageTitle(path) {
  if (path === "/") return "Accueil";
  if (path === "/login") return "Connexion";
  if (path === "/signup") return "Inscription";
  if (path.startsWith("/admin/users")) return "Utilisateurs";
  if (path.startsWith("/admin/reports")) return "Signalements";
  if (path.startsWith("/admin/exchanges")) return "Échanges";
  if (path.startsWith("/admin")) return "Administration";
  if (path.startsWith("/app/discover")) return "Annonces";
  if (path.startsWith("/app/matching")) return "Correspondances";
  if (path.startsWith("/app/exchanges")) return "Échanges";
  if (path.startsWith("/app/messages")) return "Messages";
  if (path.startsWith("/app/profile")) return "Profil";
  if (path.startsWith("/app/skills")) return "Mes annonces";
  return "Tableau de bord";
}

export default function App() {
  const location = useLocation();
  usePageTitle(pageTitle(location.pathname));
  return (
    <ErrorBoundary><div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-10">
        <AppRoutes />
      </main>
      <Footer />
    </div></ErrorBoundary>
  );
}
