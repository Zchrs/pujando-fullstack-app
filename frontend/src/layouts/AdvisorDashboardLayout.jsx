import { useLocation } from "react-router-dom";
import { DashboardShell } from "../components/DashboardShell";
import { HeaderAdvisor } from "../components/HeaderAdvisor";
import { DashboardAdvisorRouter } from "../router/AppRouter";

const titles = {
  "": "Panel de asesor",
  "/profile": "Perfil",
  "/finances": "Finanzas",
  "/sales": "Ventas",
  "/clients": "Clientes",
  "/settings": "Configuración"
};

export function AdvisorDashboardLayout() {
  const { pathname } = useLocation();
  const suffix = pathname.replace("/advisor/dashboard", "").replace(/\/$/, "");
  return <DashboardShell navigation={<HeaderAdvisor />} title={titles[suffix] || "Panel"}>
    <DashboardAdvisorRouter />
  </DashboardShell>;
}
