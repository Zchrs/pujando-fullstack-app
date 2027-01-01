import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useRealtimeVersion } from "../../../hooks/useRealtimeVersion";
import { MultiDropZone } from "../../../components/MultiDropZone";
import { normalizeAuctionImageUrl } from "../../../components/AuctionCard";
import { BaseInput } from "../../../components/BaseInput";
import { confirmAdminAction } from "../../../utils/confirmAdminAction";
// import { DummyImageSearch } from "./DummyImageSearch";
import "../../../components/bidPurchase.scss";
import "./auctionCreate.scss";

const API = (
  import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api"
).replace(/\/$/, "");
const categories = [
  "Tecnología",
  "Vehículos",
  "Hogar",
  "Coleccionables",
  "Moda",
];
const money = (n) => "COP " + Number(n).toLocaleString("es-CO");
const initial = {
  title: "",
  category: "Tecnología",
  description: "",
  image: "",
  articlePrice: "1000000",
  minPercent: "0.2",
  maxPercent: "1",
  minCost: "2000",
  maxCost: "10000",
};

export function AuctionBidManager() {
  const version = useRealtimeVersion();
  const [form, setForm] = useState(initial);
  const [reviews, setReviews] = useState([]);
  const [closed, setClosed] = useState([]);
  const [published, setPublished] = useState([]);
  const [editing, setEditing] = useState(null);
  const [termsLocked, setTermsLocked] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState([]);
  const [catalogImages, setCatalogImages] = useState([]);
  const [cover, setCover] = useState("");
  const allImages = [...images, ...catalogImages.map((c) => c.url)];
  // function toggleCatalogImage(item) {
  //   setCatalogImages((prev) =>
  //     prev.some((c) => c.url === item.url)
  //       ? prev.filter((c) => c.url !== item.url)
  //       : [...prev, item],
  //   );
  // }
  const [uploadStatus, setUploadStatus] = useState("idle");
  const [uploadKey, setUploadKey] = useState(0);
  const headers = {
    "x-token":
      localStorage.getItem("tokenAdmin") ||
      sessionStorage.getItem("tokenAdmin"),
  };
  const price = Number(form.articlePrice);
  const count =
    Number(form.minCost) > 0 ? Math.ceil(price / Number(form.minCost)) : 0;
  const bidAt = (index) => {
    const fraction = count <= 1 ? 0 : index / (count - 1);
    return Math.round(Number(form.minCost) + (Number(form.maxCost) - Number(form.minCost)) * fraction);
  };
  const validPreview =
    Number.isSafeInteger(count) && count > 0 && Number.isFinite(bidAt(0));
  const samples = validPreview
    ? Array.from({ length: Math.min(6, count) }, (_, i) =>
        Math.round((i * (count - 1)) / Math.max(1, Math.min(6, count) - 1)),
      )
    : [];
  const low = validPreview ? bidAt(0) : 0;
  const high = validPreview ? bidAt(count - 1) : 0;
  const points = samples
    .map(
      (i) =>
        `${10 + (220 * i) / Math.max(1, count - 1)},${85 - (70 * (bidAt(i) - low)) / Math.max(1, high - low)}`,
    )
    .join(" ");
  const load = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("tokenAdmin") ||
        sessionStorage.getItem("tokenAdmin");
      const options = { headers: { "x-token": token } };
      const [reviewsResponse, closedResponse] = await Promise.all([
        axios.get(API + "/auctions/admin/reviews", options),
        axios.get(API + "/auctions/admin/closed", options),
      ]);
      setReviews(reviewsResponse.data.reviews);
      setClosed(closedResponse.data.auctions);
    } catch {
      setMessage("No se pudieron cargar los pagos pendientes.");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load, version]);
  const loadPublished = useCallback(async () => {
    try { const { data } = await axios.get(API + "/auctions"); setPublished(data.auctions || []); }
    catch { setMessage("No se pudieron cargar las subastas publicadas."); }
  }, []);
  useEffect(() => { void loadPublished(); }, [loadPublished, version]);
  function resetEditor() {
    setEditing(null); setTermsLocked(false); setForm(initial); setImages([]); setCatalogImages([]);
    setCover(""); setUploadKey(k => k + 1); setUploadStatus("idle");
  }
  function editAuction(a) {
    const plan = a.plan || {};
    setEditing(a.id); setTermsLocked((a.soldBids || 0) > 0 || (a.reservedBids || 0) > 0);
    setForm({
      title: a.title || "",
      category: a.category || "Tecnología",
      description: a.description || "",
      image: a.image || "",
      ...Object.fromEntries(["articlePrice", "minPercent", "maxPercent", "minCost", "maxCost"].map(k => [k, plan[k] != null ? String(plan[k]) : initial[k]])),
    });
    const urls = a.images?.length ? a.images : a.image ? [a.image] : [];
    setImages([]); setCatalogImages(urls.map(url => ({ url }))); setCover(urls[0] || "");
    setUploadKey(k => k + 1); setUploadStatus("idle"); setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function change(e) {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "articlePrice" || name === "minPercent")
        next.minCost = String(
          Math.round(
            (Number(next.articlePrice) * Number(next.minPercent)) / 100,
          ),
        );
      if (name === "articlePrice" || name === "maxPercent")
        next.maxCost = String(
          Math.round(
            (Number(next.articlePrice) * Number(next.maxPercent)) / 100,
          ),
        );
      if (name === "minCost" && Number(next.articlePrice) > 0)
        next.minPercent = String(Number((Number(value) / Number(next.articlePrice) * 100).toFixed(6)));
      if (name === "maxCost" && Number(next.articlePrice) > 0)
        next.maxPercent = String(Number((Number(value) / Number(next.articlePrice) * 100).toFixed(6)));
      return next;
    });
  }
  async function create(e) {
    e.preventDefault();
    const confirmed = await confirmAdminAction({
      title: editing != null ? "¿Guardar cambios de la subasta?" : "¿Publicar esta subasta?",
      text: `${form.title || "Subasta"} · ${form.category} · ${validPreview ? count.toLocaleString("es-CO") : "—"} pujas calculadas.`,
      confirmText: editing != null ? "Guardar cambios" : "Publicar subasta",
    });
    if (!confirmed) return;
    setBusy(true);
    setMessage("");
    try {
      const urls = allImages.map((url) => {
        try {
          const parsed = new URL(url, window.location.origin);
          return parsed.pathname.startsWith("/uploads/") ? parsed.pathname : url;
        } catch {
          return url;
        }
      });
      const coverIndex = allImages.indexOf(cover);
      if (coverIndex > 0) urls.unshift(...urls.splice(coverIndex, 1));
      const payload = { ...form, images: urls, image: urls[0] || (editing != null ? form.image : "") || "" };
      if (editing != null) await axios.put(API + "/auctions/" + editing, payload, { headers });
      else await axios.post(API + "/auctions", payload, { headers });
      setMessage(editing != null ? "Subasta actualizada correctamente." : "Subasta creada correctamente.");
      resetEditor(); void loadPublished();
    } catch (err) {
      setMessage(err.response?.data?.message || (editing != null ? "No se pudo actualizar la subasta." : "No se pudo crear la subasta."));
    } finally {
      setBusy(false);
    }
  }
  async function review(row, action) {
    const isApproval = action === "confirm";
    const confirmed = await confirmAdminAction({
      title: isApproval ? "¿Confirmar el pago?" : "¿Rechazar el pago?",
      text: `Subasta #${row.auctionId} · ${row.quantity || 1} pujas · ${money(row.cost)}.`,
      confirmText: isApproval ? "Confirmar pago" : "Rechazar pago",
      danger: !isApproval,
    });
    if (!confirmed) return;
    setBusy(true);
    setMessage("");
    try {
      await axios.post(
        API + "/auctions/reservations/" + row.id + "/admin/" + action,
        {},
        { headers },
      );
      setMessage(
        action === "confirm"
          ? "Pago confirmado y puja vendida."
          : "Pago rechazado.",
      );
      await load();
    } catch (err) {
      setMessage(err.response?.data?.message || "No se pudo resolver el pago.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="bp-admin auction-create">
      <header className="auction-create-heading">
        <span>Gestión de subastas</span>
        <h2>{editing != null ? "Editar subasta" : "Crear subasta"}</h2>
        <p>Define el producto, sus imágenes y las condiciones de las pujas.</p>
      </header>
      <form onSubmit={create}>
        <div className="auction-create-main">
          <fieldset>
            <legend>Información del producto</legend>
            <div className="flex auction-product-fields">
              <label>
                Título
                <input
                  name="title"
                  required
                  maxLength={255}
                  value={form.title}
                  onChange={change}
                />
              </label>
              <label>
                Categoría
                <select name="category" value={form.category} onChange={change}>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <BaseInput
                id="auction-description"
                name="description"
                label="Descripción"
                placeholder="Descripción"
                isTextarea
                classs="inputs normal"
                value={form.description}
                onChange={change}
              />
            </div>
       </fieldset>

          <fieldset disabled={editing != null && termsLocked}>
            <legend>Configuración de pujas</legend>
            {editing != null && termsLocked && <p>Las condiciones están bloqueadas porque hay pujas o reservas activas.</p>}
            <div className="flex auction-product-fields">
              {[
                ["articlePrice", "Precio del artículo (COP)", "1"],
                ["minPercent", "Porcentaje mínimo (%)", "0.01"],
                ["maxPercent", "Porcentaje máximo (%)", "0.01"],
                ["minCost", "Costo mínimo de puja (COP)", "1"],
                ["maxCost", "Costo máximo de puja (COP)", "1"],
              ].map(([name, label, step]) => (
                <label key={name}>
                  {label}
                  <input
                    name={name}
                    type="number"
                    min={name.includes("Percent") ? "0.000001" : step}
                    step={name.includes("Percent") ? "any" : step}
                    required
                    value={form[name]}
                    onChange={change}
                  />
                </label>
              ))}
            </div>
          </fieldset>
           <fieldset>
            <legend>Imágenes del producto</legend>
            <p>Sube de 1 a 5 imágenes. La primera será la portada.</p>
            <MultiDropZone
              key={uploadKey}
              id="auction-images"
              name="img_url"
              type="file"
              maxFiles={5 - catalogImages.length}
              setImages={setImages}
              onStatusChange={setUploadStatus}
            />
            {catalogImages.length > 0 && <div className="auction-existing-images">
              {catalogImages.map(({ url }) => <div key={url}><img src={normalizeAuctionImageUrl(url)} alt="Imagen guardada" />
                <button type="button" onClick={() => setCatalogImages(prev => prev.filter(i => i.url !== url))}>Quitar</button></div>)}
            </div>}
            {editing != null && allImages.length > 0 && <label>Imagen de portada
              <select value={allImages.includes(cover) ? cover : allImages[0]} onChange={e => setCover(e.target.value)}>
                {allImages.map((url, i) => <option key={url} value={url}>Imagen {i + 1}</option>)}
              </select></label>}
          </fieldset>
        </div>
        <aside className="auction-create-summary">
          <h3>Resumen</h3>
          <p>
            Pujas calculadas ·{" "}
            <strong>
              {validPreview ? count.toLocaleString("es-CO") : "—"}
            </strong>
          </p>
          {validPreview && (
            <>
              <p>
                {money(price)} ÷ {money(form.minCost)} ={" "}
                {count.toLocaleString("es-CO")} pujas (redondeo hacia arriba).
              </p>
              <svg
                viewBox="0 0 240 100"
                role="img"
                aria-label="Evolución del costo de las pujas"
                className="auction-bid-chart">
                <path d="M10 10 V90 H230" fill="none" stroke="#FFC107" />
                <polyline
                  points={points}
                  fill="none"
                  stroke="#FFC107"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
              <p>
                Inicial · <strong>{money(low)}</strong>
              </p>
              <p>
                Final · <strong>{money(high)}</strong>
              </p>
              <details>
                <summary>Ver ejemplos de pujas</summary>
                <ul>
                  {samples.map((i) => (
                    <li key={i}>
                      Puja {i + 1} · {money(bidAt(i))}
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}
          <button
            disabled={
              busy ||
              uploadStatus === "uploading" ||
              uploadStatus === "error" ||
              (editing == null && !allImages.length) ||
              allImages.length > 5
            }>
            {editing != null ? "Guardar cambios" : "Publicar subasta"}
          </button>
          {editing != null && <button type="button" onClick={resetEditor}>Cancelar edición</button>}
        </aside>
      </form>
      <section className="auction-published"><h2>Subastas publicadas</h2>
        {published.length === 0 && <p>No hay subastas publicadas.</p>}
        {published.map(a => <article key={a.id}><div><strong>{a.title}</strong>
          <p>{a.category} · {a.status === "open" ? "Activa" : "Finalizada"}</p></div>
          <button type="button" disabled={busy} onClick={() => editAuction(a)}>Editar</button></article>)}
      </section>
      <h2>Pagos por revisar</h2>
      <button type="button" onClick={load} disabled={busy}>
        Actualizar
      </button>
      {reviews.length === 0 && <p>No hay pagos pendientes de revisión.</p>}
      {reviews.map((r) => (
        <article key={r.id}>
          <p>
            Subasta #{r.auctionId} · {r.quantity || 1} pujas · {money(r.cost)} ·
            Usuario {r.userId}
          </p>
          <p>Referencia · {r.paymentReference}</p>
          <button disabled={busy} onClick={() => review(r, "confirm")}>
            Confirmar pago verificado
          </button>
          <button disabled={busy} onClick={() => review(r, "reject")}>
            Rechazar
          </button>
        </article>
      ))}
      <h2>Subastas finalizadas</h2>
      {closed.length === 0 && <p>Aún no hay subastas finalizadas.</p>}
      {closed.map((a) => (
        <article key={a.id}>
          <strong>{a.title}</strong>
          <p>
            Ganador · {a.winnerId} · Precio final · {money(a.finalPrice)}
          </p>
        </article>
      ))}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
