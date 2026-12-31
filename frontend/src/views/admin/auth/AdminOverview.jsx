import { Link } from "react-router-dom";
import { ClientPanelIcon } from "../../../components/ClientPanelIcon";
import { useAdminOverview } from "../../../hooks/useAdminOverview";

const base = "/admin/dashboard";
const money = (n) => "COP " + Number(n).toLocaleString("es-CO");
function WeeklyActivity({ daily = [] }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const key = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
    return {
      label: d.toLocaleDateString("es", { weekday: "short" }).replace(".", ""),
      count: daily.find((row) => row.day === key)?.count || 0,
    };
  });
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div
      className="ap-chart"
      aria-label="Pujas confirmadas en los últimos siete días">
      {days.map((d, i) => (
        <div className="ap-chart-column" key={i}>
          <span>{d.count}</span>
          <div className="ap-chart-track">
            <div style={{ height: (d.count / max) * 100 + "%" }} />
          </div>
          <small>{d.label}</small>
        </div>
      ))}
    </div>
  );
}
export function AdminOverview() {
  const { data, error, retry } = useAdminOverview();
  const metrics = [
    ["gavel", "Subastas activas", data?.active, "En curso", "/auctions"],
    ["wallet", "Pagos pendientes", data?.pending, "Por revisar", "/finances"],
    ["users", "Clientes", data?.clients, "Registrados", "/users"],
    [
      "check",
      "Subastas cerradas",
      data?.closed,
      "Total finalizadas",
      "/auctions",
    ],
  ];
  return (
    <div className="ap-overview">
      <section className="ap-hero">
        <div>
          <div className="ap-eyebrow">CENTRO DE OPERACIONES</div>
          <h1>Resumen administrativo</h1>
          <p>Supervisa subastas, pagos y actividad de la plataforma.</p>
        </div>
        <Link to={base + "/auctions"} className="ap-create">
          <ClientPanelIcon name="plus" size={19} />
          Crear subasta
        </Link>
      </section>
      <h2>Indicadores generales</h2>
      <div className="ap-metrics">
        {metrics.map(([icon, label, value, caption, path], i) => (
          <Link className="ap-metric" to={base + path} key={label}>
            <span className={"ap-metric-icon metric-" + i}>
              <ClientPanelIcon name={icon} />
            </span>
            <div>
              <small>{label}</small>
              <strong>
                {value == null ? "—" : value.toLocaleString("es-CO")}
              </strong>
            </div>
            <p>{caption}</p>
          </Link>
        ))}
      </div>
      {error && (
        <div role="alert" className="ap-error">
          No se pudo cargar el resumen.{" "}
          <button onClick={retry}>Reintentar</button>
        </div>
      )}
      <div className="ap-overview-grid">
        <section className="ap-card">
          <h2>Actividad de subastas</h2>
          <p>Pujas confirmadas · últimos 7 días</p>
          {data ? (
            <WeeklyActivity daily={data.daily} />
          ) : (
            !error && <p>Cargando actividad…</p>
          )}
        </section>
        <section className="ap-card">
          <h2>Pagos por revisar</h2>
          <p>Solicitudes pendientes de confirmación</p>
          {data &&
            (data.reviews.length ? (
              <div className="ap-reviews">
                {data.reviews.map((r) => (
                  <div key={r.id}>
                    <span className="ap-review-icon">
                      <ClientPanelIcon name="wallet" size={19} />
                    </span>
                    <div>
                      <strong>{r.title}</strong>
                      <small>
                        #{r.auctionId} · {money(r.cost)}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="ap-empty">No hay pagos pendientes.</p>
            ))}
          <Link className="ap-text-link" to={base + "/finances"}>
            Revisar pagos <ClientPanelIcon name="arrow" size={16} />
          </Link>
        </section>
      </div>
      <section className="ap-card">
        <div className="ap-card-head">
          <h2>Subastas recientes</h2>
          <Link className="ap-text-link" to={base + "/auctions"}>
            Ver todas <ClientPanelIcon name="arrow" size={16} />
          </Link>
        </div>
        {data &&
          (data.recent.length ? (
            <div className="ap-table-wrap">
              <table className="ap-table">
                <thead>
                  <tr>
                    <th>Artículo</th>
                    <th>Categoría</th>
                    <th>Pujas vendidas</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <strong>{a.title}</strong>
                      </td>
                      <td>{a.category}</td>
                      <td>
                        {a.sold} / {a.total}
                      </td>
                      <td>
                        <span
                          className={
                            "ap-status" +
                            (a.status === "closed" ? " closed" : "")
                          }>
                          {a.status === "closed" ? "Cerrada" : "Activa"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="ap-empty">Aún no hay subastas.</p>
          ))}
      </section>
    </div>
  );
}
