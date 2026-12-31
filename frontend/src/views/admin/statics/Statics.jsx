import Chart from "react-apexcharts";
import { useAdminOverview } from "../../../hooks/useAdminOverview";

const STATUS_CONFIG = [
  { key: "confirmed", label: "Aceptadas", color: "#2FA84F" },
  { key: "review", label: "En revisión", color: "#F5B800" },
  { key: "pending", label: "Sin confirmar", color: "#3182CE" },
  { key: "expired", label: "Vencidas", color: "#E8890C" },
  { key: "rejected", label: "Rechazadas", color: "#E5484D" },
  { key: "cancelled", label: "Canceladas", color: "#8A94A6" },
];

const cop = value => "COP " + Number(value || 0).toLocaleString("es-CO");

export function Statics() {
  const { data, error, retry } = useAdminOverview();
  if (error) return <div className="ap-error" role="alert">No se pudieron cargar las estadísticas. <button onClick={retry}>Reintentar</button></div>;
  if (!data) return <div className="ap-section-empty">Cargando estadísticas…</div>;

  const statusMap = new Map((data.bidTransactionsByStatus || []).map(item => [item.status, item]));
  const statusRows = STATUS_CONFIG.map(cfg => ({
    ...cfg,
    transactions: statusMap.get(cfg.key)?.transactions || 0,
    bids: statusMap.get(cfg.key)?.bids || 0,
    amount: statusMap.get(cfg.key)?.amount || 0,
  }));
  const totalTransactions = statusRows.reduce((sum, item) => sum + item.transactions, 0);

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    return { key, label: date.toLocaleDateString("es", { weekday: "short", day: "numeric" }) };
  });

  const dailyMap = new Map();
  for (const row of data.dailyTransactions || []) {
    dailyMap.set(`${row.day}:${row.status}`, row);
  }

  const dailySeries = STATUS_CONFIG.map(cfg => ({
    name: cfg.label,
    data: days.map(d => dailyMap.get(`${d.key}:${cfg.key}`)?.transactions || 0),
  }));

  const dailyChartOptions = {
    chart: { type: "bar", stacked: true, toolbar: { show: false }, fontFamily: "inherit", background: "transparent" },
    theme: { mode: "dark" },
    colors: STATUS_CONFIG.map(s => s.color),
    plotOptions: { bar: { borderRadius: 6, columnWidth: "52%" } },
    dataLabels: { enabled: false },
    xaxis: { categories: days.map(d => d.label) },
    yaxis: { title: { text: "Transacciones" }, labels: { formatter: val => Math.round(val) } },
    legend: { position: "bottom" },
    tooltip: {
      y: { formatter: val => `${Number(val).toLocaleString("es-CO")} transacciones` },
    },
  };

  const donutOptions = {
    chart: { type: "donut", fontFamily: "inherit", background: "transparent" },
    theme: { mode: "dark" },
    labels: statusRows.map(s => s.label),
    colors: statusRows.map(s => s.color),
    legend: { position: "bottom" },
    dataLabels: { enabled: true },
    plotOptions: {
      pie: {
        donut: {
          size: "62%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Total",
              formatter: () => totalTransactions.toLocaleString("es-CO"),
            },
          },
        },
      },
    },
    tooltip: {
      y: {
        formatter: (val, { seriesIndex }) => {
          const item = statusRows[seriesIndex];
          return `${val} transacciones · ${item.bids.toLocaleString("es-CO")} pujas · ${cop(item.amount)}`;
        },
      },
    },
  };

  const bidsByStatusOptions = {
    chart: { type: "bar", toolbar: { show: false }, fontFamily: "inherit", background: "transparent" },
    theme: { mode: "dark" },
    colors: statusRows.map(s => s.color),
    plotOptions: { bar: { horizontal: true, distributed: true, borderRadius: 6, barHeight: "58%" } },
    dataLabels: { enabled: true, formatter: val => Number(val).toLocaleString("es-CO") },
    xaxis: { categories: statusRows.map(s => s.label), title: { text: "Cantidad de pujas" } },
    legend: { show: false },
    tooltip: {
      y: {
        formatter: (val, { dataPointIndex }) => {
          const item = statusRows[dataPointIndex];
          return `${Number(val).toLocaleString("es-CO")} pujas (${cop(item.amount)})`;
        },
      },
    },
  };

  const categoriesOptions = {
    chart: { type: "bar", toolbar: { show: false }, fontFamily: "inherit", background: "transparent" },
    theme: { mode: "dark" },
    colors: ["#34B0BE"],
    plotOptions: { bar: { horizontal: true, borderRadius: 6, barHeight: "56%" } },
    dataLabels: { enabled: true },
    xaxis: { categories: data.categories.map(c => c.name), title: { text: "Subastas" } },
    tooltip: { y: { formatter: val => `${val} subastas` } },
  };

  return <div className="ap-statistics">
    <div className="ap-stat-summary">
      {[
        ["Activas", data.active],
        ["Cerradas", data.closed],
        ["Clientes", data.clients],
        ["Transacciones de pujas", totalTransactions],
      ].map(([label, value]) =>
        <div className="ap-card" key={label}><small>{label}</small><strong>{Number(value || 0).toLocaleString("es-CO")}</strong></div>)}
    </div>
    <div className="ap-overview-grid">
      <section className="ap-card">
        <h2>Transacciones de pujas por día</h2>
        <p>Últimos 7 días · Desde aceptadas hasta canceladas</p>
        <Chart options={dailyChartOptions} series={dailySeries} type="bar" height={300} />
      </section>
      <section className="ap-card">
        <h2>Distribución por estado</h2>
        <p>Todas las transacciones de pujas</p>
        {totalTransactions > 0 ? (
          <Chart options={donutOptions} series={statusRows.map(s => s.transactions)} type="donut" height={300} />
        ) : (
          <div className="ap-section-empty">Aún no hay transacciones de pujas registradas.</div>
        )}
      </section>
      <section className="ap-card">
        <h2>Pujas por estado de transacción</h2>
        <p>Volumen total de pujas y valor en COP</p>
        <Chart
          options={bidsByStatusOptions}
          series={[{ name: "Pujas", data: statusRows.map(s => s.bids) }]}
          type="bar"
          height={290}
        />
      </section>
      <section className="ap-card">
        <h2>Subastas por categoría</h2>
        <p>Total publicado</p>
        {data.categories.length ? (
          <Chart
            options={categoriesOptions}
            series={[{ name: "Subastas", data: data.categories.map(c => c.count) }]}
            type="bar"
            height={290}
          />
        ) : (
          <p>No hay categorías con subastas.</p>
        )}
      </section>
    </div>
  </div>;
}
