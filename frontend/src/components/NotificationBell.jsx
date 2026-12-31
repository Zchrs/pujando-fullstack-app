/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ClientPanelIcon } from "./ClientPanelIcon";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";
import "./notifications.scss";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
function destination(audience, kind) {
  if (audience === "admin") return "/admin/dashboard/" + ({ payment: "finances", auction: "auctions", user: "users", request: "comunications" }[kind] || "");
  return kind === "auction" ? "/auctions" : "/client/dashboard/offers";
}
export function NotificationBell({ audience = "client" }) {
  const version = useRealtimeVersion();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const root = useRef(null);
  const tokenName = audience === "admin" ? "tokenAdmin" : "tokenUser";
  const token = localStorage.getItem(tokenName) || sessionStorage.getItem(tokenName);
  useEffect(() => {
    if (!token) { setItems([]); setUnread(0); return; }
    let active = true;
    axios.get(API + "/notifications/" + audience, { headers: { "x-token": token } })
      .then(({ data }) => { if (active) { setItems(data.notifications); setUnread(data.unread); setError(""); } })
      .catch(() => { if (active) setError("No se pudieron cargar las notificaciones."); });
    return () => { active = false; };
  }, [audience, token, version, attempt]);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!root.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  async function markRead() {
    try {
      await axios.post(API + "/notifications/" + audience + "/read", {}, { headers: { "x-token": token } });
      setAttempt(n => n + 1);
    } catch { setError("No se pudieron marcar como leídas."); }
  }
  async function markOneRead(item) {
    if (item.isRead) return;
    setItems(prev => prev.map(n => (n.id === item.id ? { ...n, isRead: 1 } : n)));
    setUnread(prev => Math.max(0, prev - 1));
    try {
      await axios.post(API + "/notifications/" + audience + "/" + item.id + "/read", {}, { headers: { "x-token": token } });
    } catch {
      setAttempt(n => n + 1);
    }
  }
  if (!token) return null;
  return <div className="workspace-bell" ref={root}>
    <button type="button" className="workspace-bell-button" aria-label={"Notificaciones" + (unread ? ", " + unread + " sin leer" : "")}
      aria-expanded={open} onClick={() => setOpen(v => !v)}>
      <ClientPanelIcon name="bell" />{unread > 0 && <span className="workspace-bell-count">{unread > 99 ? "99+" : unread}</span>}
    </button>
    {open && <section className="workspace-bell-panel" aria-label="Notificaciones">
      <header><strong>Notificaciones</strong><button type="button" disabled={!unread} onClick={markRead}>Marcar leídas</button></header>
      {error && <p role="alert">{error} <button type="button" onClick={() => setAttempt(n => n + 1)}>Reintentar</button></p>}
      {!items.length && !error && <p>No tienes notificaciones.</p>}
      <div className="workspace-bell-list">{items.map(item => <Link key={item.id}
        className={item.isRead ? "" : "unread"} to={destination(audience, item.kind)}
        onClick={() => { void markOneRead(item); setOpen(false); }}>
        <strong>{item.title}</strong><span>{item.message}</span>
        <small>{new Date(item.createdAt).toLocaleString("es-CO")}</small>
      </Link>)}</div>
    </section>}
  </div>;
}
