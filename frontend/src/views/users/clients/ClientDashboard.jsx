import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { ClientPanelIcon } from "../../../components/ClientPanelIcon";
import { Tabs } from "../../../components/Tabs";
import { BidPurchaseDialog } from "../../../components/BidPurchaseDialog";
import { resolveAuctionImage } from "../../../components/AuctionCard";
import { useRealtimeVersion } from "../../../hooks/useRealtimeVersion";

const API = (
  import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api"
).replace(/\/$/, "");
const base = "/client/dashboard";
const money = (n) => "COP " + Number(n || 0).toLocaleString("es-CO");
function favoritesCount() {
  try {
    const ids = JSON.parse(localStorage.getItem("auctionFavorites") || "[]");
    return Array.isArray(ids) ? ids.length : 0;
  } catch {
    return 0;
  }
}
function useActivity() {
  const version = useRealtimeVersion();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    const token =
      localStorage.getItem("tokenUser") || sessionStorage.getItem("tokenUser");
    setError(false);
    axios
      .get(API + "/auctions/me/activity", { headers: { "x-token": token } })
      .then(({ data: result }) => {
        if (live) setData(result.activity);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, [attempt, version]);
  return { data, error, retry: () => setAttempt((n) => n + 1) };
}
function ActivityList({ items, emptyText, onContinuePayment }) {
  return items.length ? (
    <div className="cp-activity-list">
      {items.map((item) => (
        <div key={item.id} className="cp-activity-row" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link to={"/auctions/" + item.auctionId} style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0, color: "inherit", textDecoration: "none" }}>
            <img src={resolveAuctionImage(item)} alt="" />
            <div className="cp-activity-info">
              <strong>{item.title}</strong>
              <small>{item.category} · {item.userBids || item.quantity || 0} {(item.userBids || item.quantity || 0) === 1 ? "puja" : "pujas"}</small>
              <span>{money(item.cost ?? item.totalCost)}</span>
              {item.standingText && (
                <small className={"cp-standing " + (item.isLeading ? "leading" : "behind")}>
                  {item.standingText}
                </small>
              )}
              {item.reservationStatus === "review" && <small>Comprobante enviado · {item.paymentReference || ""}</small>}
            </div>
            <span
              className={
                "cp-status " +
                (item.status === "Ganada"
                  ? "won"
                  : item.status === "Activa"
                    ? "live"
                    : "")
              }>
              {item.status}
            </span>
          </Link>
          {onContinuePayment && item.reservationStatus === "pending" && String(item.paymentReference || "").startsWith("LNK_") && (
            <button
              type="button"
              style={{ border: 0, borderRadius: 9, padding: "10px 14px", background: "#ffc107", color: "#17191d", fontWeight: 700, cursor: "pointer", flexShrink: 0 }}
              onClick={() => onContinuePayment(item)}>
              Continuar pago
            </button>
          )}
        </div>
      ))}
    </div>
  ) : (
    <div className="cp-empty">
      {emptyText || "Aún no tienes pujas confirmadas."}{" "}
      <Link to="/auctions">Explorar subastas</Link>
    </div>
  );
}
function GavelArt() {
  return (
    <svg className="cp-hero-art" viewBox="0 0 200 150" aria-hidden="true">
      <defs>
        <linearGradient id="cp-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFD23F" />
          <stop offset="1" stopColor="#F5B800" />
        </linearGradient>
        <radialGradient id="cp-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFC107" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFC107" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Resplandor cálido + medallón oscuro */}
      <circle cx="100" cy="72" r="62" fill="url(#cp-glow)" />
      <circle cx="100" cy="72" r="54" fill="#121418" stroke="#2E333D" strokeWidth="1.5" />
      <circle
        cx="100"
        cy="72"
        r="45"
        fill="none"
        stroke="#FFC107"
        strokeOpacity="0.35"
        strokeDasharray="3 6"
      />

      {/* Destellos */}
      <circle cx="54" cy="38" r="2.5" fill="#FFC107" opacity="0.85" />
      <circle cx="148" cy="32" r="2" fill="#FFC107" opacity="0.6" />
      <circle cx="142" cy="112" r="2.5" fill="#FFC107" opacity="0.5" />

      {/* Mazo */}
      <g transform="rotate(-35 100 72)">
        <rect x="95" y="56" width="10" height="54" rx="5" fill="url(#cp-gold)" />
        <rect
          x="66"
          y="32"
          width="68"
          height="30"
          rx="8"
          fill="url(#cp-gold)"
          stroke="rgba(17, 19, 23, 0.35)"
          strokeWidth="1.5"
        />
        <rect x="59" y="29" width="12" height="36" rx="5" fill="#F5B800" />
        <rect x="129" y="29" width="12" height="36" rx="5" fill="#F5B800" />
        <line x1="84" y1="36" x2="84" y2="58" stroke="rgba(17, 19, 23, 0.28)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="116" y1="36" x2="116" y2="58" stroke="rgba(17, 19, 23, 0.28)" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Ondas de impacto */}
      <g fill="none" stroke="#FFC107" strokeWidth="3" strokeLinecap="round" opacity="0.85">
        <path d="M138 52a20 20 0 0 1 6 12" />
        <path d="M146 42a32 32 0 0 1 10 20" opacity="0.55" />
      </g>

      {/* Base / sombra */}
      <rect x="74" y="120" width="52" height="7" rx="3.5" fill="#2E333D" />
      <ellipse cx="100" cy="134" rx="34" ry="4.5" fill="#FFC107" opacity="0.18" />
    </svg>
  );
}
function ActivityChart({ daily = [] }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + index);
    const key = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
    return {
      label: d.toLocaleDateString("es", { weekday: "short" }).replace(".", ""),
      count: daily.find((x) => x.day === key)?.count || 0,
    };
  });
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div
      className="cp-chart"
      aria-label="Pujas confirmadas en los últimos siete días">
      {days.map((d, i) => (
        <div className="cp-chart-column" key={i}>
          <span>{d.count}</span>
          <div className="cp-chart-track">
            <div style={{ height: (d.count / max) * 100 + "%" }} />
          </div>
          <small>{d.label}</small>
        </div>
      ))}
    </div>
  );
}
export function ClientDashboard() {
  const user = useSelector((state) => state.auth.user);
  const { data, error, retry } = useActivity();
  const stats = [
    [
      "gavel",
      "Pujas realizadas",
      data?.bids,
      data ? "En " + data.auctions + " subastas" : "Participaciones",
    ],
    ["heart", "Favoritos", favoritesCount(), "Artículos guardados"],
    ["check", "Subastas ganadas", data?.wins, "Subastas finalizadas"],
  ];
  return (
    <div className="cp-dashboard">
      <section className="cp-hero">
        <div>
          <div className="cp-eyebrow">RESUMEN DE CUENTA</div>
          <h1>Hola, {user?.name || "cliente"}</h1>
          <p>Consulta tus pujas y sigue tus subastas desde aquí.</p>
          <Link to="/auctions" className="cp-hero-button">
            Explorar subastas <ClientPanelIcon name="arrow" size={17} />
          </Link>
        </div>
        <GavelArt />
      </section>
      <h2>Actividad de tu cuenta</h2>
      <div className="cp-stats">
        {stats.map(([icon, label, value, caption], i) => (
          <div className="cp-stat" key={label}>
            <span className={"cp-stat-icon stat-" + i}>
              <ClientPanelIcon name={icon} />
            </span>
            <div>
              <small>{label}</small>
              <strong>{value ?? "—"}</strong>
            </div>
            <p>{caption}</p>
          </div>
        ))}
      </div>
      {error && (
        <div className="cp-error" role="alert">
          No se pudo cargar tu actividad.{" "}
          <button onClick={retry}>Reintentar</button>
        </div>
      )}
      <div className="cp-dashboard-grid">
        <section className="cp-panel">
          <div className="cp-panel-head">
            <div>
              <h2>Mis pujas recientes</h2>
              <p>Seguimiento de tus últimas participaciones</p>
            </div>
            <Link to={base + "/offers"}>
              Ver todas <ClientPanelIcon name="arrow" size={16} />
            </Link>
          </div>
          {data ? (
            <ActivityList items={data.recent.slice(0, 5)} />
          ) : (
            !error && <p>Cargando actividad…</p>
          )}
        </section>
        <div className="cp-side-panels">
          <section className="cp-panel">
            <h2>Estado de actividad</h2>
            <p>Últimos 7 días</p>
            {data && <ActivityChart daily={data.daily} />}
          </section>
          <section className="cp-panel">
            <h2>Accesos rápidos</h2>
            <div className="cp-quick">
              {[
                ["heart", "Ver favoritos", "/favorites"],
                ["box", "Mis subastas", "/auctions"],
              ].map(([icon, label, path]) => (
                <Link key={path} to={base + path}>
                  <ClientPanelIcon name={icon} size={19} />
                  {label}
                  <ClientPanelIcon name="arrow" size={16} />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
export function ClientBidHistory({ history = false }) {
  const { data, error, retry } = useActivity();
  const [resume, setResume] = useState(null);
  const pending = data?.myAuctions?.pending || [];
  return (
    <section className="cp-panel cp-dashboard">
      <h1>{history ? "Historial" : "Mis pujas"}</h1>
      {error ? (
        <p role="alert">
          No se pudo cargar la actividad.{" "}
          <button onClick={retry}>Reintentar</button>
        </p>
      ) : data && history ? (
        <ActivityList items={data.recent || []} emptyText="Aún no tienes pujas aprobadas." />
      ) : data ? (
        <Tabs tabs={[
          {
            label: "Pujas aprobadas",
            content: <ActivityList
              items={[
                ...(data.myAuctions?.inProgress || []),
                ...(data.myAuctions?.underReview || []),
                ...(data.myAuctions?.won || []),
                ...(data.myAuctions?.lost || []),
              ]}
              emptyText="Aún no tienes pujas aprobadas."
            />,
          },
          {
            label: "Pendientes",
            content: <ActivityList
              items={pending}
              emptyText="No tienes compras de pujas pendientes."
              onContinuePayment={(item) => setResume({
                item: { ...item, id: item.auctionId },
                reservation: {
                  id: item.reservationId,
                  cost: item.totalCost,
                  quantity: item.userBids,
                  expiresAt: item.expiresAt,
                  paymentReference: item.paymentReference,
                },
              })}
            />,
          },
          {
            label: "Pujas rechazadas",
            content: <ActivityList
              items={data.myAuctions?.rejected || []}
              emptyText="No tienes pujas o pagos rechazados."
            />,
          },
        ]} />
      ) : (
        <p>Cargando actividad…</p>
      )}
      {history && data?.bids > 50 && <p>Se muestran las 50 pujas más recientes.</p>}
      {resume && !history && (
        <BidPurchaseDialog
          item={resume.item}
          initialReservation={resume.reservation}
          onClose={() => setResume(null)}
          onUpdate={retry}
        />
      )}
    </section>
  );
}
