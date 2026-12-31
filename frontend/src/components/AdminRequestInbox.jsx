import { useEffect, useState } from "react";
import axios from "axios";
import { Tabs } from "./Tabs";
import { ClientPanelIcon } from "./ClientPanelIcon";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
function RequestList({ items, error, retry }) {
  if (error) return <div className="ap-error" role="alert">No se pudieron cargar las solicitudes. <button onClick={retry}>Reintentar</button></div>;
  if (!items) return <div className="ap-section-empty">Cargando solicitudes…</div>;
  if (!items.length) return <div className="ap-section-empty"><ClientPanelIcon name="message" />No hay solicitudes en esta sección.</div>;
  return <div className="ap-request-list">{items.map(item => <details key={item.id}>
    <summary><span className="ap-review-icon"><ClientPanelIcon name="file" size={19} /></span>
      <span><strong>{item.title || "Solicitud sin título"}</strong><small>{item.fullname || "Cliente"} · {new Date(item.date).toLocaleDateString("es-CO")}</small></span></summary>
    <p>{item.description || "Sin descripción."}</p>
  </details>)}</div>;
}
export function AdminRequestInbox() {
  const version = useRealtimeVersion();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    const token = localStorage.getItem("tokenAdmin") || sessionStorage.getItem("tokenAdmin");
    setError(false);
    axios.get(API + "/admin/workspace/requests", { headers: { "x-token": token } })
      .then(({ data: result }) => { if (live) setData(result.requests); })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [attempt, version]);
  const list = key => <RequestList items={data?.[key]} error={error} retry={() => setAttempt(n => n + 1)} />;
  return <Tabs tabs={[
    { label: "Problemas recibidos", content: list("issues") },
    { label: "En revisión", content: list("pending") },
    { label: "PQRS recibidas", content: list("pqrs") }
  ]} />;
}
