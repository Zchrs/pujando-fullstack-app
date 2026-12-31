import { useEffect, useState } from "react";
import axios from "axios";
import { useRealtimeVersion } from "../../../hooks/useRealtimeVersion";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
export function Reports() {
  const version = useRealtimeVersion();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState("all");
  useEffect(() => {
    let live = true;
    setError(false);
    axios.get(API + "/auctions").then(({ data }) => { if (live) setRows(data.auctions || []); })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [attempt, version]);
  const visible = (rows || []).filter(a => status === "all" || a.status === status);
  function download() {
    const escape = value => '"' + String(value ?? "").replace(/"/g, '""') + '"';
    const lines = [["Artículo", "Categoría", "Estado", "Pujas vendidas", "Pujas totales"],
      ...visible.map(a => [a.title, a.category, a.status === "closed" ? "Cerrada" : "Activa", a.soldBids || 0, a.plan?.totalBids])];
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.map(row => row.map(escape).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "reporte-subastas.csv"; link.click();
    URL.revokeObjectURL(url);
  }
  return <section className="ap-card ap-report">
    <div className="ap-card-head"><div><h2>Reporte de subastas</h2><p>Consulta los resultados y descarga el listado.</p></div>
      <button className="ap-action" disabled={!rows || !visible.length} onClick={download}>Descargar CSV</button></div>
    <label className="ap-filter">Estado <select value={status} onChange={e => setStatus(e.target.value)}>
      <option value="all">Todos</option><option value="open">Activas</option><option value="closed">Cerradas</option>
    </select></label>
    {error ? <div className="ap-error" role="alert">No se pudo cargar el reporte. <button onClick={() => setAttempt(n => n + 1)}>Reintentar</button></div> :
      !rows ? <p>Cargando reporte…</p> : visible.length ? <div className="ap-table-wrap"><table className="ap-table">
        <thead><tr><th>Artículo</th><th>Categoría</th><th>Pujas vendidas</th><th>Estado</th></tr></thead>
        <tbody>{visible.map(a => <tr key={a.id}><td><strong>{a.title}</strong></td><td>{a.category}</td>
          <td>{a.soldBids || 0} / {a.plan?.totalBids || 0}</td><td><span className={"ap-status" + (a.status === "closed" ? " closed" : "")}>
            {a.status === "closed" ? "Cerrada" : "Activa"}</span></td></tr>)}</tbody>
      </table></div> : <p className="ap-section-empty">No hay resultados para este estado.</p>}
  </section>;
}
