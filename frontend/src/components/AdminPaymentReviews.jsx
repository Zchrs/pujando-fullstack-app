import { useEffect, useState } from "react";
import axios from "axios";
import { ClientPanelIcon } from "./ClientPanelIcon";
import { confirmAdminAction } from "../utils/confirmAdminAction";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const headers = () => ({ "x-token": localStorage.getItem("tokenAdmin") || sessionStorage.getItem("tokenAdmin") });
export function AdminPaymentReviews() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(null);
  useEffect(() => {
    let live = true;
    axios.get(API + "/auctions/admin/reviews", { headers: headers() })
      .then(({ data }) => { if (live) { setRows(data.reviews); setError(""); } })
      .catch(() => { if (live) setError("No se pudieron cargar los pagos."); });
    return () => { live = false; };
  }, [attempt]);
  async function resolve(row, action) {
    const isApproval = action === "confirm";
    const approved = await confirmAdminAction({
      title: isApproval ? "¿Confirmar este pago?" : "¿Rechazar este pago?",
      text: `Subasta #${row.auctionId} · ${row.quantity || 1} pujas · COP ${Number(row.cost).toLocaleString("es-CO")}.`,
      confirmText: isApproval ? "Confirmar pago" : "Rechazar pago",
      danger: !isApproval,
    });
    if (!approved) return;
    setBusy(row.id); setError("");
    try {
      await axios.post(API + "/auctions/reservations/" + row.id + "/admin/" + action, {}, { headers: headers() });
      setRows(prev => prev.filter(r => r.id !== row.id));
    } catch { setError("No se pudo actualizar el pago."); }
    finally { setBusy(null); }
  }
  return <section className="ap-payment-reviews">
    <div className="ap-card-head"><div><h2>Pagos de pujas</h2><p>Confirma cada pago después de verificar su referencia.</p></div>
      <button className="ap-action secondary" onClick={() => setAttempt(n => n + 1)}>Actualizar</button></div>
    {error && <p className="ap-error" role="alert">{error}</p>}
    {!rows && !error && <p>Cargando pagos…</p>}
    {rows?.length === 0 && <div className="ap-section-empty"><ClientPanelIcon name="wallet" />No hay pagos pendientes de revisión.</div>}
    {rows?.map(r => <article className="ap-payment-row" key={r.id}>
      <div><strong>Subasta #{r.auctionId}</strong><small>{r.quantity || 1} pujas · Referencia · {r.paymentReference}</small></div>
      <b>COP {Number(r.cost).toLocaleString("es-CO")}</b>
      <div className="ap-payment-actions"><button className="ap-action" disabled={!!busy} onClick={() => resolve(r, "confirm")}>Confirmar pago</button>
        <button className="ap-action secondary" disabled={!!busy} onClick={() => resolve(r, "reject")}>Rechazar</button></div>
    </article>)}
  </section>;
}
export function AdminSectionEmpty({ title }) {
  return <div className="ap-section-empty"><ClientPanelIcon name="file" /><div><strong>{title}</strong>
    <p>Esta sección aún no tiene datos conectados.</p></div></div>;
}
