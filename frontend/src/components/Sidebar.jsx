/* eslint-disable react/prop-types */
import { Link, useLocation } from "react-router-dom";
import styled from "styled-components";
import { scrollTop } from "../../globalActions";

const items = [
  { label: "Inicio", to: "/", icon: "home" },
  { label: "Mis ofertas", to: "/my-offers", icon: "gavel" },
  { label: "Favoritos", to: "/favorites", icon: "heart" },
  { label: "Mis subastas", to: "/client/dashboard/auctions", icon: "box" },
  { label: "Historial", to: "/activity", icon: "history" },
];

const Icon = ({ name }) => {
  const p = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
  switch (name) {
    case "home":
      return (
        <svg {...p}>
          <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z" />
        </svg>
      );
    case "gavel":
      return (
        <svg {...p}>
          <path d="M14.5 4.5l5 5-3 3-5-5 3-3z" />
          <path d="M11.5 7.5l-7 7a1.5 1.5 0 0 0 2.1 2.1l7-7" />
          <path d="M3 20h10" />
        </svg>
      );
    case "heart":
      return (
        <svg {...p}>
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      );
    case "box":
      return (
        <svg {...p}>
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      );
    case "history":
      return (
        <svg {...p}>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
          <polyline points="12 7 12 12 15.5 14" />
        </svg>
      );
    default:
      return null;
  }
};

export const Sidebar = () => {
  const location = useLocation();
  return (
    <SidebarWrapper>
      <nav className="sidebar">
        {items.map((it) => {
          const active = location.pathname === it.to;
          return (
            <Link
              key={it.to}
              to={it.to}
              onClick={scrollTop}
              className={`sidebar-item${active ? " active" : ""}`}
            >
              <span className="sidebar-icon"><Icon name={it.icon} /></span>
              <span className="sidebar-label">{it.label}</span>
            </Link>
          );
        })}
      </nav>
    </SidebarWrapper>
  );
};

const SidebarWrapper = styled.aside`
  width: 200px;
  flex-shrink: 0;
  .sidebar {
    display: grid;
    gap: 6px;
    padding: 4px 0;
  }
  .sidebar-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 11px 14px;
    border-radius: 10px;
    color: #FFC400;
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
    transition: background 0.2s, color 0.2s;
  }
  .sidebar-item:hover {
    background: rgba(20, 20, 25, 0.04);
  }
  .sidebar-item.active {
    background: #1B1B21;
    color: #FFC400;
    font-weight: 600;
  }
  .sidebar-icon {
    display: flex;
    color: inherit;
  }
  .sidebar-item.active .sidebar-icon {
    color: #FFC400;
  }

  @media (max-width: 900px) {
    width: 100%;
    .sidebar {
      grid-auto-flow: column;
      grid-auto-columns: max-content;
      overflow-x: auto;
      padding: 0;
    }
  }
`;
