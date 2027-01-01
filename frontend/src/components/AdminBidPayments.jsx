import { useEffect, useState } from "react";
import axios from "axios";
import { ClientPanelIcon } from "./ClientPanelIcon";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";
import { confirmAdminAction } from "../utils/confirmAdminAction";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const headers = () => ({ "x-token": localStorage.getItem("tokenAdmin") || sessionStorage.getItem("tokenAdmin") });
const labels = { pending: "Pendientes de revisión", approved: "Aprobadas", rejected: "Canceladas", cancelled: "Canceladas", expired: "Vencidas" };
const paymentStates = { pending: "Reserva sin confirmar", review: "Pendiente de revisión", confirmed: "Aprobada",
  rejected: "Rechazada", cancelled: "Cancelada", expired: "Vencida" };
const money = value => "COP " + Number(value).toLocaleString("es-CO");
const date = value => value ? new Date(value).toLocaleString("es-CO") : "—";

export function AdminBidPayments({ status }) {
  const version = useRealtimeVersion();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [boldPaymentIds, setBoldPaymentIds] = useState("");
  const [reconciling, setReconciling] = useState(false);
  const [reconcileMessage, setReconcileMessage] = useState("");
  useEffect(() => {
    let active = true;
    setRows(null); setError("");
    const url = API + "/auctions/admin/payments" + (status === "all" ? "" : "/" + status);
    axios.get(url, { headers: headers(), params: status === "all" ? { page } : {} })
      .then(({ data }) => { if (active) {
        setRows(data.payments);
        if (data.pagination) { setPagination(data.pagination); if (data.pagination.page !== page) setPage(data.pagination.page); }
      } })
      .catch(() => { if (active) setError("No se pudieron cargar los pagos."); });
    return () => { active = false; };
  }, [status, attempt, page, version]);

  async function resolve(row, action) {
    const isApproval = action === "confirm";
    const approved = await confirmAdminAction({
      title: isApproval ? "¿Aprobar este pago?" : "¿Rechazar este pago?",
      text: `${row.title || `Subasta #${row.auctionId}`} · ${row.quantity || 1} pujas · ${money(row.cost)}.`,
      confirmText: isApproval ? "Sí, aprobar pago" : "Sí, rechazar pago",
      danger: !isApproval,
    });
    if (!approved) return;
    setBusy(row.id); setError("");
    try {
      await axios.post(API + "/auctions/reservations/" + row.id + "/admin/" + action, {}, { headers: headers() });
      if (status === "all") setAttempt(n => n + 1);
      else setRows(previous => previous?.filter(item => item.id !== row.id));
    } catch (err) { setError(err.response?.data?.message || "No se pudo actualizar el pago."); }
    finally { setBusy(null); }
  }
  async function reconcileBold() {
    const paymentIds = [...new Set(boldPaymentIds.split(/[\s,;]+/).map(id => id.trim()).filter(Boolean))];
    if (!paymentIds.length) return;
    const approved = await confirmAdminAction({
      title: "¿Verificar y aprobar pagos de Bold?",
      text: `Se consultarán ${paymentIds.length} ID${paymentIds.length === 1 ? "" : "s"} en Bold. Solo se aprobarán los pagos que coincidan con una reserva por monto y correo.`,
      confirmText: "Verificar pagos",
    });
    if (!approved) return;
    setReconciling(true); setReconcileMessage(""); setError("");
    try {
      const { data } = await axios.post(API + "/auctions/admin/payments/bold/reconcile", { paymentIds }, { headers: headers() });
      const approved = (data.payments || []).filter(payment => !payment.alreadyApproved).length;
      setReconcileMessage(approved ? `${approved} pago${approved === 1 ? "" : "s"} de Bold conciliado${approved === 1 ? "" : "s"} y aprobado${approved === 1 ? "" : "s"}.` : "Estos pagos ya estaban aprobados.");
      setBoldPaymentIds("");
      setAttempt(n => n + 1);
    } catch (err) {
      setError(err.response?.data?.message || "No se pudieron conciliar los pagos de Bold.");
    } finally { setReconciling(false); }
  }
  return <section className="ap-payment-reviews">
    <div className="ap-card-head">
      <div><h2>{status === "all" ? "Pagos de pujas" : "Pujas · " + labels[status]}</h2><p>{status === "all" ? "Todos los registros de compras y reservas de pujas." : status === "pending" ? "Verifica la referencia antes de resolver cada pago." : "Historial de pujas " + labels[status].toLowerCase() + "."}</p></div>
      <button className="ap-action secondary" disabled={!!busy} onClick={() => setAttempt(n => n + 1)}>Actualizar</button>
    </div>
    {status === "all" && <div className="ap-bold-reconcile">
      <div><strong>Recuperar pagos históricos de Bold</strong><p>Verifica el ID, estado, monto y correo del comprador en Bold antes de aprobar la reserva coincidente.</p></div>
      <label htmlFor="bold-payment-ids">IDs de transacción (uno por línea)</label>
      <textarea id="bold-payment-ids" rows={2} maxLength={1000} value={boldPaymentIds}
        onChange={event => setBoldPaymentIds(event.target.value)} placeholder="Ej.: T51ELBGSB1M" />
      <button className="ap-action" disabled={reconciling || !boldPaymentIds.trim()} onClick={reconcileBold}>
        {reconciling ? "Verificando en Bold…" : "Verificar y aprobar pagos"}
      </button>
      {reconcileMessage && <p className="ap-success" role="status">{reconcileMessage}</p>}
    </div>}
    {error && <p role="alert" className="ap-error">{error}</p>}
    {!rows && !error && <p>Cargando pagos…</p>}
    {rows?.length === 0 && <div className="ap-section-empty"><ClientPanelIcon name="wallet" />No hay pagos en este estado.</div>}
    {rows?.map(row => <article className="ap-payment-row" key={row.id}>
      <div><strong>{row.title || "Subasta #" + row.auctionId}{String(row.paymentReference || "").startsWith("[CRYPTO ") && <span className="ap-crypto-badge">Cripto</span>}</strong>
        <small>Subasta #{row.auctionId} · {row.guestDetails ? "Invitado " + row.guestDetails.name + " " + row.guestDetails.lastname : "Cliente " + row.userId}</small>
        {row.guestDetails && <small>{row.guestDetails.phone} · {row.guestDetails.email}</small>}
        <small>{row.quantity} pujas · Referencia {row.paymentReference || "—"}</small>
        {row.status && <small>Estado · {paymentStates[row.status] || row.status}</small>}
        <small>Registro · {date(row.createdAt)}</small></div>
      <b>{money(row.cost)}</b>
      {(status === "pending" || (status === "all" && row.status === "review")) && <div className="ap-payment-actions">
        <button className="ap-action" disabled={!!busy} onClick={() => resolve(row, "confirm")}>Aprobar pago</button>
        <button className="ap-action secondary" disabled={!!busy} onClick={() => resolve(row, "reject")}>Rechazar</button>
      </div>}
    </article>)}
    {status === "all" && pagination && <nav className="ap-pagination" aria-label="Páginas de pagos">
      <small>{pagination.total} registros · Página {pagination.page} de {pagination.totalPages}</small>
      <div className="ap-payment-actions">
        <button className="ap-action secondary" disabled={page <= 1 || !!busy} onClick={() => setPage(p => p - 1)}>Anterior</button>
        <button className="ap-action secondary" disabled={page >= pagination.totalPages || !!busy} onClick={() => setPage(p => p + 1)}>Siguiente</button>
      </div>
    </nav>}
  </section>;
}
