import { useEffect, useState } from "react";
import axios from "axios";
import Chart from "react-apexcharts";
import { useRealtimeVersion } from "../../../hooks/useRealtimeVersion";
import "./revenueCharts.scss";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const money = (amount) => `COP ${Number(amount || 0).toLocaleString("es-CO")}`;
const adminHeaders = () => ({ "x-token": localStorage.getItem("tokenAdmin") || sessionStorage.getItem("tokenAdmin") });

const chartColors = ["#16C7B7", "#2E94D1", "#F1B51C", "#73C849", "#F05561", "#8068E8", "#F28C38", "#36B7E7", "#D85AAB"];

function RevenueChart({ title, rows, type, horizontal = false }) {
  const orderedRows = type === "donut" ? [...rows].sort((a, b) => b.amount - a.amount) : rows;
  const topRows = orderedRows.slice(0, type === "donut" ? 8 : horizontal ? 12 : orderedRows.length);
  const remainder = orderedRows.slice(topRows.length).reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const chartRows = type === "donut" && remainder > 0 ? [...topRows, { label: "Otros", amount: remainder }] : topRows;
  const isCircular = type === "donut";
  const options = {
    chart: { type, toolbar: { show: false }, background: "transparent", foreColor: "#EAF7FA", fontFamily: "inherit" },
    ...(isCircular ? { labels: chartRows.map((row) => row.label) } : {}),
    plotOptions: { bar: { horizontal, borderRadius: 5, columnWidth: "58%" }, pie: { donut: { size: "58%" } } },
    dataLabels: { enabled: isCircular, formatter: (value) => `${value.toFixed(1)}%`, style: { fontSize: "12px", fontWeight: 700 }, dropShadow: { enabled: false } },
    stroke: { colors: ["#12384A"], width: 2, curve: "smooth" },
    ...(isCircular ? { legend: { position: "bottom", fontSize: "12px", labels: { colors: "#D6E8ED" }, itemMargin: { horizontal: 8, vertical: 4 } } } : {
      legend: { show: false },
      xaxis: horizontal
        ? { labels: { formatter: (v) => `$${Number(v).toLocaleString("es-CO")}` } }
        : { categories: chartRows.map((row) => row.label), labels: { rotate: -35, trim: true } },
      yaxis: horizontal
        ? { categories: chartRows.map((row) => row.label), labels: { maxWidth: 160 } }
        : { labels: { formatter: (v) => `$${Number(v).toLocaleString("es-CO")}` } },
      grid: { borderColor: "#285061", strokeDashArray: 4 },
      fill: { type: type === "area" ? "gradient" : "solid", gradient: { opacityFrom: 0.5, opacityTo: 0.04 } },
    }),
    tooltip: { y: { formatter: money } },
    colors: chartColors,
    theme: { mode: "dark" },
  };
  return <article className="revenue-chart-card">
    <h3>{title}</h3>
    {chartRows.length ? <Chart options={options} series={isCircular ? chartRows.map((row) => row.amount) : [{ name: "Recaudo", data: chartRows.map((row) => row.amount) }]} type={type} height={330} /> : <p>No hay recaudo aprobado para mostrar.</p>}
  </article>;
}

export function RevenueCharts() {
  const version = useRealtimeVersion();
  const [revenue, setRevenue] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError("");
    axios.get(API + "/auctions/admin/revenue", { headers: adminHeaders() })
      .then(({ data }) => { if (active) setRevenue(data.revenue); })
      .catch((err) => { if (active) setError(err.response?.data?.message || "No se pudo cargar el resumen de recaudo."); });
    return () => { active = false; };
  }, [attempt, version]);

  if (error) return <section className="revenue-charts"><p role="alert">{error}</p><button onClick={() => setAttempt((n) => n + 1)}>Reintentar</button></section>;
  if (!revenue) return <section className="revenue-charts"><p>Cargando recaudo…</p></section>;

  return <section className="revenue-charts">
    <article className="revenue-total-card">
      <span>Recaudo total general</span>
      <strong>{money(revenue.total)}</strong>
      <small>Solo incluye pagos de pujas aprobados.</small>
    </article>
    <div className="revenue-chart-grid">
      <RevenueChart title="Recaudo por subasta" rows={revenue.auctions || []} type="donut" />
      <RevenueChart title="Recaudo por número de puja" rows={revenue.bids || []} type="area" />
      <RevenueChart title="Recaudo por usuario" rows={revenue.users || []} type="bar" horizontal />
    </div>
  </section>;
}
