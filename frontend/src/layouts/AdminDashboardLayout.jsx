import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { DashboardAdminRouter } from "../router/AppRouter";
import { startCheckingAdmin, startLogoutAdmin } from "../actions/authActions";
import { ClientPanelIcon } from "../components/ClientPanelIcon";
import { AdminSection } from "../components/AdminSection";
import { NotificationBell } from "../components/NotificationBell";
import { DeployUpdateBanner } from "../components/DeployUpdateBanner";
import "./adminDashboard.scss";
import { getImg } from "../../globalActions";

const base = "/admin/dashboard";
const links = [
  ["", "Resumen", "home"],
  ["/auctions", "Subastas", "gavel"],
  ["/users", "Usuarios", "users"],
  ["/finances", "Finanzas", "wallet"],
  ["/comunications", "PQR y problemas", "message"],
  ["/statics", "Estadísticas", "chart"],
  ["/reports", "Reportes", "file"],
  ["/settings", "Configuración", "settings"],
  ["/herramientas", "Herramientas", "box"],
];
export function AdminDashboardLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const admin = useSelector((state) => state.authAdmin.admin);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    dispatch(startCheckingAdmin());
  }, [dispatch]);
  const name = admin?.fullname || "Administrador";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  function logout() {
    dispatch(startLogoutAdmin());
    navigate("/admin/auth/login");
  }
  return (
    <div className="ap-shell">
      <aside className={"ap-sidebar" + (menu ? " ap-sidebar-open" : "")}>
        <Link className="ap-brand" to="/">
          <img src={getImg("svg", "logo", "svg")} alt="" />
        </Link>
        <nav aria-label="Panel administrativo">
          {links.map(([path, label, icon]) => (
            <NavLink
              key={path}
              end={path === ""}
              to={base + path}
              onClick={() => setMenu(false)}
              className={({ isActive }) =>
                "ap-nav-link" + (isActive ? " active" : "")
              }>
              <ClientPanelIcon name={icon} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ap-account">
          <span className="ap-avatar">{initials}</span>
          <div>
            <strong>{name}</strong>
            <small>Administrador</small>
          </div>
        </div>
        <button className="ap-logout" onClick={logout}>
          <ClientPanelIcon name="exit" size={18} />
          Cerrar sesión
        </button>
      </aside>
      <div className="ap-workspace">
        <header className="ap-topbar">
          <button
            className="ap-menu-toggle"
            aria-label="Mostrar menú"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}>
            <ClientPanelIcon name="menu" />
          </button>
          <strong>Panel administrativo</strong>
          <div className="ap-top-actions">
            <NotificationBell audience="admin" />
            <span className="ap-avatar">{initials}</span>
          </div>
        </header>
        <DeployUpdateBanner />
        <main className="ap-main">
          <AdminSection>
            <DashboardAdminRouter />
          </AdminSection>
        </main>
      </div>
    </div>
  );
}
