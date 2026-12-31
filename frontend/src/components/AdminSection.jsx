import { Link, useLocation } from "react-router-dom";
import { ClientPanelIcon } from "./ClientPanelIcon";
import "./adminSections.scss";

const sections = {
  auctions: ["Subastas", "Gestiona publicaciones, pujas y pagos de cada subasta.", "gavel"],
  users: ["Usuarios", "Consulta clientes y asesores de la plataforma.", "users"],
  finances: ["Finanzas", "Consulta los pagos y sus estados de revisión.", "wallet"],
  comunications: ["PQRS y problemas", "Organiza las solicitudes y los reportes de clientes.", "message"],
  statics: ["Estadísticas", "Consulta la actividad de las subastas en la plataforma.", "chart"],
  reports: ["Reportes", "Consulta y exporta información de las subastas.", "file"],
  settings: ["Configuración", "Administra los datos de cobro y las preferencias del panel.", "settings"],
  herramientas: ["Herramientas", "Accede a las herramientas administrativas anteriores.", "box"],
  clients: ["Clientes", "Consulta los clientes registrados.", "users"],
  validations: ["Validaciones", "Consulta las validaciones pendientes.", "check"],
  "user-status": ["Estado de usuarios", "Consulta los estados de los usuarios.", "users"],
  sales: ["Ventas", "Consulta la información de ventas.", "wallet"],
  "recent-auctions": ["Subastas recientes", "Consulta las publicaciones recientes.", "gavel"],
  "auctions-for-rent": ["En arrendamiento", "Consulta las publicaciones en arrendamiento.", "box"],
  "aproved-auctions": ["Aprobadas", "Consulta las publicaciones aprobadas.", "check"],
  "rejected-auctions": ["Rechazadas", "Consulta las publicaciones rechazadas.", "file"]
};
export function AdminSection({ children }) {
  const { pathname } = useLocation();
  const key = pathname.split("/")[3]?.toLowerCase();
  if (!key) return children;
  const [title, description, icon] = sections[key] || ["Administración", "Consulta esta sección del panel.", "box"];
  return <div className="ap-section">
    <header className="ap-section-header">
      <div className="ap-section-crumb"><Link to="/admin/dashboard">Panel</Link><span>/</span><span>{title}</span></div>
      <div className="ap-section-heading"><div><h1>{title}</h1><p>{description}</p></div>
        <span className="ap-section-icon"><ClientPanelIcon name={icon} size={25} /></span></div>
    </header>
    <div className="ap-section-body">{children}</div>
  </div>;
}
