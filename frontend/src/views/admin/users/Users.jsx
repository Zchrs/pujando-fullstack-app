import { useEffect, useState } from "react";
import axios from "axios";
import { Tabs } from "../../../components/Tabs";
import { useRealtimeVersion } from "../../../hooks/useRealtimeVersion";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");

function DirectoryTable({ rows, error, retry, mode = "registered" }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  if (error) return <div className="ap-error" role="alert">No se pudo cargar el directorio. <button onClick={retry}>Reintentar</button></div>;
  if (!rows) return <div className="ap-section-empty">Cargando directorio…</div>;
  const filtered = rows.filter(r =>
    [r.name, r.lastname, r.email, r.auctionTitle].join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const current = Math.min(page, pages);
  return <section className="ap-directory">
    <div className="ap-directory-toolbar">
      <label>Buscar <input placeholder="Nombre, correo o subasta" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} /></label>
      <small>{filtered.length} registros</small>
    </div>
    {filtered.length ? <div className="ap-table-wrap"><table className="ap-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Correo</th>
          <th>Teléfono</th>
          {mode === "winners" && <th>Subasta</th>}
          {(mode === "guests" || mode === "winners") && <th>Pujas compradas</th>}
          <th>Estado</th>
        </tr>
      </thead>
      <tbody>
        {filtered.slice((current - 1) * 10, current * 10).map(r => <tr key={r.id}>
          <td><strong>{[r.name, r.lastname].filter(Boolean).join(" ") || "—"}</strong></td>
          <td>{r.email || "—"}</td>
          <td>{r.phone || "—"}</td>
          {mode === "winners" && <td>{r.auctionTitle || "—"}</td>}
          {(mode === "guests" || mode === "winners") && <td>{Number(r.totalBids || 0).toLocaleString("es-CO")}</td>}
          <td>
            {mode === "winners" ? (
              <span className={"ap-status" + (r.auctionStatus === "Finalizada" ? "" : " closed")}>
                {r.auctionStatus || "Ganador"}
              </span>
            ) : mode === "guests" ? (
              <span className={"ap-status" + (r.isVerified ? "" : " closed")}>
                {r.isVerified ? "Con pujas confirmadas" : "Pendiente"}
              </span>
            ) : (
              <span className={"ap-status" + (r.isVerified ? "" : " closed")}>
                {r.isVerified ? "Verificado" : "Pendiente"}
              </span>
            )}
          </td>
        </tr>)}
      </tbody>
    </table></div> : <div className="ap-section-empty">No hay registros para mostrar.</div>}
    <div className="ap-pagination">
      <button className="ap-action secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}>Anterior</button>
      <span>{current} / {pages}</span>
      <button className="ap-action secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>Siguiente</button>
    </div>
  </section>;
}

export function Users() {
  const version = useRealtimeVersion();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    const token = localStorage.getItem("tokenAdmin") || sessionStorage.getItem("tokenAdmin");
    setError(false);
    axios.get(API + "/admin/workspace/directory", { headers: { "x-token": token } })
      .then(({ data: result }) => { if (live) setData(result); })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [attempt, version]);

  const retry = () => setAttempt(n => n + 1);
  return <Tabs tabs={[
    { label: "Registrados", content: <DirectoryTable rows={data?.clients} error={error} retry={retry} mode="registered" /> },
    { label: "Invitados", content: <DirectoryTable rows={data?.guests} error={error} retry={retry} mode="guests" /> },
    { label: "Ganadores", content: <DirectoryTable rows={data?.winners} error={error} retry={retry} mode="winners" /> },
  ]} />;
}
