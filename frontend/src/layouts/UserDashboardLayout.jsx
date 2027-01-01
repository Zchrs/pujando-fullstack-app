/* eslint-disable no-unused-vars */
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import axios from "axios";
import { startLogout } from "../actions/authActions";
import { DashboardClientsRouter } from "../router/AppRouter";
import { ClientPanelIcon } from "../components/ClientPanelIcon";
import { NotificationBell } from "../components/NotificationBell";
import { DeployUpdateBanner } from "../components/DeployUpdateBanner";
import { Avatar } from "../components/Avatar";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";
import "./clientDashboard.scss";
import { getImg } from "../../globalActions";

const API = (
  import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api"
).replace(/\/$/, "");

const base = "/client/dashboard";
const links = [
  ["", "Resumen", "home"],
  ["/offers", "Mis pujas", "gavel"],
  ["/favorites", "Favoritos", "heart"],
  ["/auctions", "Mis subastas", "box"],
  ["/history", "Historial", "clock"],
  ["/testimonials", "Testimonios", "check"],
  ["/profile", "Mi perfil", "user"],
  // ["/documents", "Documentos", "file"],
];
export function UserDashboardLayout() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const version = useRealtimeVersion();
  const [menu, setMenu] = useState(false);
  const [standings, setStandings] = useState([]);
  const name = user?.name || "Cliente";

  useEffect(() => {
    const token =
      localStorage.getItem("tokenUser") || sessionStorage.getItem("tokenUser");
    if (!token) return;
    let active = true;
    axios
      .get(API + "/auctions/me/activity", { headers: { "x-token": token } })
      .then(({ data }) => {
        if (!active) return;
        const recent = (data?.activity?.recent || []).filter(
          (item) => item.status === "Activa"
        );
        const byAuction = new Map();
        for (const item of recent) {
          if (!byAuction.has(item.auctionId)) {
            byAuction.set(item.auctionId, item);
          }
        }
        setStandings([...byAuction.values()]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [version]);
  function logout() {
    dispatch(startLogout());
    navigate("/auth/client/login");
  }
  return (
    <div className="cp-shell">
      <aside className={"cp-sidebar" + (menu ? " cp-sidebar-open" : "")}>
        <Link to="/" className="cp-brand">
          <img src={getImg("svg", "logo", "svg")} alt="" />
        </Link>
        <div className="cp-nav-label">MI ESPACIO</div>
        <nav aria-label="Panel de cliente">
          {links.map(([suffix, label, icon]) => (
            <NavLink
              key={suffix}
              end
              to={base + suffix}
              onClick={() => setMenu(false)}
              className={({ isActive }) =>
                "cp-nav-link" + (isActive ? " active" : "")
              }>
              <ClientPanelIcon name={icon} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="cp-account">
          <Avatar
            img="default-avatar"
            avtsmall={true}
            clas="avatar tumb"
            userClient={true}
            classWhite="avatar #F5F5F7"
          />
        </div>
        <button className="cp-logout" onClick={logout}>
          <ClientPanelIcon name="exit" size={18} />
          Cerrar sesión
        </button>
      </aside>
      <div className="cp-workspace">
        <header className="cp-topbar">
          <button
            className="cp-menu-toggle"
            aria-label="Mostrar menú"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}>
            <ClientPanelIcon name="menu" />
          </button>
          <strong>Panel de cliente</strong>
          {standings.length > 0 && (
            <div
              className="cp-marquee"
              aria-label="Estado actual de tus subastas">
              <div className="cp-marquee-track">
                {standings.map((item) => (
                  <Link
                    key={item.auctionId}
                    to={`/auctions/${item.auctionId}`}
                    className={
                      "cp-marquee-item " +
                      (item.isLeading ? "leading" : "behind")
                    }>
                    <strong>{ item.title }:</strong> {"¡" + item.standingText + "!"}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <div className="cp-top-actions">
            <NotificationBell audience="client" />
            <Link to={base + "/profile"} aria-label="Mi perfil">
              <Avatar img="default-avatar" avtsmall={true} clas="avatar tumb" />
            </Link>
          </div>
        </header>
        <DeployUpdateBanner />
        <main className="cp-main">
          <DashboardClientsRouter />
        </main>
      </div>
    </div>
  );
}
