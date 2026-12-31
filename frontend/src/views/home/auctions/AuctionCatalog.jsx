/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";
import { useRealtimeVersion } from "../../../hooks/useRealtimeVersion";
import { AuctionCard } from "../../../components/AuctionCard";
import { AuctionDetail as AuctionDetailContent } from "../../../components/AuctionDetail";
import {
  PRODUCT_PHOTO_MAP,
  resolveAuctionImage,
} from "../../../components/AuctionCard";
import { BidPurchaseDialog } from "../../../components/BidPurchaseDialog";
import interiorImage from "../../../assets/img/jpg/interior.jpeg";
import "./auctionCatalog.scss";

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
const fashionTypes = ["Todas", "Ropa", "Calzado", "Bolsos"];
const categoryImages = {
  Tecnología: PRODUCT_PHOTO_MAP["laptop-rtx"],
  Vehículos: PRODUCT_PHOTO_MAP["moto-yamaha"],
  Hogar: interiorImage,
  Coleccionables: PRODUCT_PHOTO_MAP["reloj-seiko"],
  Moda: "/fashion/jacket.svg",
};
const categoryFallbacks = {
  Tecnología: "/categories/technology.svg",
  Vehículos: "/categories/vehicles.svg",
  Coleccionables: "/categories/collectibles.svg",
};

function useCatalog() {
  const version = useRealtimeVersion();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    if (!version) setStatus("loading");
    axios
      .get(API + "/auctions")
      .then(({ data }) => {
        if (!active) return;
        setItems(Array.isArray(data.auctions) ? data.auctions : []);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [attempt, version]);
  useEffect(() => {
    const socket = io(API.replace(/\/api$/, ""));
    socket.on("bid:placed", ({ auction }) => {
      if (auction)
        setItems((prev) =>
          prev.map((item) => (item.id === auction.id ? auction : item)),
        );
    });
    socket.on("auction:created", ({ auction }) => {
      if (auction)
        setItems((prev) => [
          auction,
          ...prev.filter((item) => item.id !== auction.id),
        ]);
    });
    socket.on("auction:updated", ({ auction }) => {
      if (auction)
        setItems((prev) =>
          prev.map((item) => (item.id === auction.id ? auction : item)),
        );
    });
    return () => socket.disconnect();
  }, []);
  return {
    items,
    status,
    retry: () => setAttempt((n) => n + 1),
    update: (auction) =>
      setItems((prev) =>
        prev.map((item) => (item.id === auction.id ? auction : item)),
      ),
  };
}

function useFavorites() {
  const [ids, setIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("auctionFavorites") || "[]");
    } catch {
      return [];
    }
  });
  function toggle(id) {
    setIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        localStorage.setItem("auctionFavorites", JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }
  return { ids, toggle };
}

function duration(value = "") {
  const units = { d: 1440, h: 60, m: 1 };
  return (
    [...String(value).matchAll(/(\d+)\s*([dhm])/gi)].reduce(
      (sum, match) => sum + Number(match[1]) * units[match[2].toLowerCase()],
      0,
    ) || Infinity
  );
}

function CatalogCard(props) { return <AuctionCard {...props} />; }
export function AuctionCatalog() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const q = (params.get("q") || "").trim().toLocaleLowerCase();
  const fashion = category === "Moda";
  const [type, setType] = useState("Todas");
  const [newOnly, setNewOnly] = useState(false);
  const [sort, setSort] = useState("default");
  const [bidItemId, setBidItemId] = useState(null);
  const { items, status, retry, update } = useCatalog();
  const bidItem = items.find((x) => x.id === bidItemId) || null;
  const favorites = useFavorites();
  useEffect(() => {
    setType("Todas");
    setNewOnly(false);
  }, [category]);
  function changeCategory(value) {
    const next = new URLSearchParams(params);
    if (value) next.set("category", value);
    else next.delete("category");
    setParams(next);
  }
  const visible = items
    .filter(
      (item) =>
        (!category || item.category === category) &&
        (!q ||
          [item.title, item.name, item.description].some((v) =>
            String(v || "")
              .toLocaleLowerCase()
              .includes(q),
          )) &&
        (!fashion || type === "Todas" || item.subcategory === type) &&
        (!newOnly || item.condition === "Nuevo"),
    )
    .sort((a, b) =>
      sort === "price"
        ? a.numericPrice - b.numericPrice
        : sort === "time"
          ? duration(a.endsAt) - duration(b.endsAt)
          : sort === "bids"
            ? b.bids - a.bids
            : 0,
    );
  function clear() {
    setType("Todas");
    setNewOnly(false);
    setSort("default");
  }
  return (
    <main className="ac-page">
      <nav className="ac-crumb" aria-label="Ruta">
        <Link to="/">Inicio</Link> / <Link to="/auctions">Subastas</Link>
        {category && " / " + category}
      </nav>
      <section
        data-category={category || "Todas"}
        className={
          "ac-hero" +
          (fashion ? " ac-fashion" : "") +
          (categoryImages[category] ? " ac-has-image" : "")
        }>
        <div>
          <div className="ac-eyebrow">● &nbsp; {category || "Catálogo"}</div>
          <h1>
            {fashion
              ? "Moda en subasta"
              : category
                ? category + " en subasta"
                : "Explorar subastas"}
          </h1>
          <p>
            {fashion
              ? "Prendas y accesorios para tu próximo gran hallazgo."
              : "Encuentra oportunidades y haz tu oferta."}
          </p>
        </div>
        {categoryImages[category] && (
          <img
            className="ac-category-image"
            src={categoryImages[category]}
            alt=""
            onError={(e) => {
              const fallback = categoryFallbacks[category];
              if (fallback && !e.currentTarget.dataset.fallback) {
                e.currentTarget.dataset.fallback = "true";
                e.currentTarget.src = fallback;
              }
            }}
            key={category}
          />
        )}
      </section>
      <div className="ac-chips" aria-label="Categorías">
        {["Todas", ...categories].map((c) => (
          <button
            type="button"
            key={c}
            aria-pressed={(category || "Todas") === c}
            onClick={() => changeCategory(c === "Todas" ? "" : c)}>
            {c}
          </button>
        ))}
      </div>
      {fashion && (
        <div className="ac-chips ac-subtypes" aria-label="Tipos de moda">
          {fashionTypes.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="ac-layout">
        <aside className="ac-filters">
          <h2>Filtros</h2>
          <div className="ac-filter-label">Estado</div>
          <label>
            <input
              type="checkbox"
              checked={newOnly}
              onChange={(e) => setNewOnly(e.target.checked)}
            />{" "}
            Solo nuevos
          </label>
          <div className="ac-filter-label">Disponibilidad</div>
          <span>● &nbsp; Subastas activas</span>
          <button type="button" onClick={clear}>
            Limpiar filtros
          </button>
        </aside>
        <section className="ac-results">
          <div className="ac-toolbar">
            <div>
              <h2>
                {category ? "Subastas de " + category : "Todas las subastas"}
              </h2>
              <div className="ac-count" aria-live="polite">
                {status === "ready" ? visible.length + " resultados" : ""}
              </div>
            </div>
            <label className="ac-sort">
              Ordenar
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="default">Predeterminado</option>
                <option value="price">Menor precio</option>
                <option value="time">Cierran primero</option>
                <option value="bids">Más ofertas</option>
              </select>
            </label>
          </div>
          {status === "loading" ? (
            <p>Cargando subastas…</p>
          ) : status === "error" ? (
            <div className="ac-empty">
              No se pudo cargar el catálogo.{" "}
              <button onClick={retry}>Reintentar</button>
            </div>
          ) : visible.length === 0 ? (
            <div className="ac-empty">
              No hay subastas para estos filtros.{" "}
              <button onClick={clear}>Limpiar filtros</button>
            </div>
          ) : (
            <div className="ac-grid">
              {visible.map((item) => (
                <CatalogCard
                  key={item.id}
                  item={item}
                  favorite={favorites.ids.includes(item.id)}
                  onFavorite={() => favorites.toggle(item.id)}
                  onBid={() => setBidItemId(item.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
      {bidItem && (
        <BidPurchaseDialog
          item={bidItem}
          onClose={() => setBidItemId(null)}
          onUpdate={update}
        />
      )}
    </main>
  );
}

export function AuctionDetail() {
  const { propertyId } = useParams();
  const navigate = useNavigate();
  const { items, status, retry, update } = useCatalog();
  const item = items.find((x) => String(x.id) === propertyId);
  const favorites = useFavorites();
  const [bidOpen, setBidOpen] = useState(false);
  const closeDetail = () => navigate("/auctions", { replace: true });
  useEffect(() => {
    if (bidOpen) return;
    const onKey = e => { if (e.key === "Escape") navigate("/auctions", { replace: true }); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bidOpen, navigate]);
  return (
    <>
    <AuctionCatalog />
    <div className="ac-detail-overlay" onClick={closeDetail}>
    <section className="ac-detail-modal" role="dialog" aria-modal="true" aria-label="Detalle de subasta" onClick={e => e.stopPropagation()}>
      <header className="ac-detail-header">
        <nav className="ac-crumb"><Link to="/auctions">Subastas</Link> / Detalle</nav>
        <button type="button" className="ac-detail-close" onClick={closeDetail} aria-label="Cerrar detalle">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </header>
      {status === "loading" ? (
        <p>Cargando…</p>
      ) : status === "error" ? (
        <button onClick={retry}>Reintentar</button>
      ) : !item ? (
        <p>Subasta no encontrada.</p>
      ) : (
        <AuctionDetailContent key={item.id} item={item}
          favorite={favorites.ids.includes(item.id)}
          onFavorite={() => favorites.toggle(item.id)}
          onBid={() => setBidOpen(true)} />
      )}
      {bidOpen && item && (
        <BidPurchaseDialog
          item={item}
          onClose={() => setBidOpen(false)}
          onUpdate={update}
        />
      )}
    </section>
    </div>
    </>
  );
}

export function CatalogFavorites() {
  const { items, status, retry, update } = useCatalog();
  const favorites = useFavorites();
  const [bidItemId, setBidItemId] = useState(null);
  const bidItem = items.find((x) => x.id === bidItemId) || null;
  const saved = items.filter((item) => favorites.ids.includes(item.id));
  return (
    <main className="ac-page">
      <nav className="ac-crumb">
        <Link to="/">Inicio</Link> / Favoritos
      </nav>
      <div className="ac-toolbar">
        <h2>Mis favoritos</h2>
        <Link to="/auctions">Explorar subastas</Link>
      </div>
      {status === "loading" ? (
        <p>Cargando…</p>
      ) : status === "error" ? (
        <button onClick={retry}>Reintentar</button>
      ) : saved.length ? (
        <div className="ac-grid">
          {saved.map((item) => (
            <CatalogCard
              key={item.id}
              item={item}
              favorite
              onFavorite={() => favorites.toggle(item.id)}
              onBid={() => setBidItemId(item.id)}
            />
          ))}
        </div>
      ) : (
        <div className="ac-empty">Aún no tienes subastas guardadas.</div>
      )}
      {bidItem && (
        <BidPurchaseDialog
          item={bidItem}
          onClose={() => setBidItemId(null)}
          onUpdate={update}
        />
      )}
    </main>
  );
}
