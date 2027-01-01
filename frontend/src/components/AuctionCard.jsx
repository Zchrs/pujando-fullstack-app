/* eslint-disable react/prop-types */
import { Link } from "react-router-dom";
import { useState } from "react";
import styled from "styled-components";
import { getImg } from "../../globalActions";

export const PRODUCT_PHOTO_MAP = {
  "laptop-rtx":
    "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=700&q=80",
  "moto-yamaha":
    "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=700&q=80",
  "reloj-seiko":
    "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=700&q=80",
  "ps5-consola":
    "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=700&q=80",
};

const KNOWN_IMAGES = new Set([
  "casa",
  "house",
  "unidad",
  "ap1",
  "ap2",
  "ap3",
  "ap4",
  "ap5",
  "ap6",
  "default",
  "ap5 (2)",
  "interior",
]);

const API_ORIGIN = (
  import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api"
).replace(/\/api\/?$/, "");

export function normalizeAuctionImageUrl(url) {
  if (!url || typeof url !== "string") return url;
  if (url.startsWith("/uploads/")) return `${API_ORIGIN}${url}`;
  if (url.startsWith("http://api.pujando.co/")) {
    return url.replace("http://api.pujando.co/", "https://api.pujando.co/");
  }
  return url;
}

export function resolveAuctionImage(item) {
  if (item.images && item.images.length) return normalizeAuctionImageUrl(item.images[0]);
  if (item.image) return normalizeAuctionImageUrl(item.image);
  const key = item.img || item.thumb;
  if (key && PRODUCT_PHOTO_MAP[key]) return PRODUCT_PHOTO_MAP[key];
  if (key && KNOWN_IMAGES.has(key)) return getImg("jpg", key, "webp");
  return getImg("jpg", "casa", "webp");
}

export const AuctionCard = ({ item, onBid, favorite: controlledFavorite, onFavorite }) => {
  const [favorite, setFavorite] = useState(() => {
    try { return JSON.parse(localStorage.getItem("auctionFavorites") || "[]").includes(item.id); }
    catch { return false; }
  });
  function toggleFavorite() {
    if (onFavorite) { onFavorite(); return; }
    try {
      const ids = JSON.parse(localStorage.getItem("auctionFavorites") || "[]");
      const next = ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id];
      localStorage.setItem("auctionFavorites", JSON.stringify(next));
      setFavorite(next.includes(item.id));
    } catch { /* Storage unavailable */ }
  }
  const title = item.title || item.name || "Subasta";
  const soldBids = item.soldBids ?? 0;
  const articleAmount = Number(item.plan?.articlePrice) ||
    Number(String(item.initialPrice || item.price || "").replace(/\D/g, ""));
  const nextBidCost = Number(item.nextBidCost) || 0;
  const currentBidPrice = nextBidCost > 0
    ? `$${nextBidCost.toLocaleString("es-CO")}`
    : "—";
  const commercialPrice = articleAmount > 0 ? "COP " + "$" + articleAmount.toLocaleString("es-CO") : "—";
  const remainingBids = item.remainingBids ?? 0;
  const highestBid = Number(item.highestBid) || 0;
    const displayAmount = highestBid > 400000 ? highestBid : Math.round(articleAmount * 0.1);
  const currentPrice = displayAmount > 0 ? "COP " + "$" + displayAmount.toLocaleString("es-CO") : "—";
  const img = resolveAuctionImage(item);

  const handleQuickBid = (e) => {
    if (onBid) {
      e.preventDefault();
      onBid(item);
    }
  };

  return (
    <CardWrapper>
      <div className="card">
        <Link to={`/auctions/${item.id}`} className="card-img">
          <img
            src={img}
            alt={title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = getImg("jpg", "casa", "webp");
            }}
          />
          <span className="card-timer">
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round">
              <path d="m12 3 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5" />
            </svg>
            {Number(remainingBids).toLocaleString("es-CO")} {Number(remainingBids) === 1 ? "Restante" : "Restantes"}
          </span>
        </Link>
        <button type="button" className="card-favorite" aria-label={(controlledFavorite ?? favorite) ? "Quitar de favoritos" : "Agregar a favoritos"}
          aria-pressed={controlledFavorite ?? favorite} onClick={toggleFavorite}>
          <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill={(controlledFavorite ?? favorite) ? "currentColor" : "none"}
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.8 8.6c0 4.1-5.1 7.8-8.8 10.5-3.7-2.7-8.8-6.4-8.8-10.5a4.6 4.6 0 0 1 8.8-1.9 4.6 4.6 0 0 1 8.8 1.9Z" />
          </svg>
        </button>

        <div className="card-body">
          <Link to={`/auctions/${item.id}`} className="card-title">
            {title}
          </Link>
          {item.imageCredits?.filter(c => c.url === img && /^https:\/\/commons\.wikimedia\.org\//.test(c.page)).map(c =>
            <small key={c.url}>Foto: <a href={c.page} target="_blank" rel="noreferrer">{c.author} · {c.license}</a></small>)}
          <div className="card-prices">
            <p className="card-info">Precio Comercial</p>
            <span className="card-current">{ commercialPrice }</span>
          </div>
          <div className="card-prices">
            <p className="card-info">Puja ahora de {currentBidPrice} en {currentBidPrice} y toma la delantera por un precio final de:</p>
            <span className="card-current-secondary">{ currentPrice }</span>
          </div>
          <div className="card-footer">
            <span className="card-bids">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round">
                <path d="M14.5 4.5l5 5-3 3-5-5 3-3z" />
                <path d="M11.5 7.5l-7 7a1.5 1.5 0 0 0 2.1 2.1l7-7" />
                <path d="M3 20h10" />
              </svg>
              {Number(soldBids).toLocaleString("es-CO")} {soldBids === 1 ? "puja" : "pujas"}
            </span>
            <Link
              to={`/auctions/${item.id}`}
              className="pj-btn pj-btn--primary card-bid"
              onClick={handleQuickBid}>
              Pujar
            </Link>
          </div>
        </div>
      </div>
    </CardWrapper>
  );
};

const CardWrapper = styled.div`
  .card {
    position: relative;
    background: #181B20;
    border: 1px solid #2A2E37;
    border-radius: 16px;
    box-shadow: var(--pj-shadow-sm);
    overflow: hidden;
    display: grid;
    grid-template-rows: auto 1fr;
    transition:
      transform 0.2s,
      box-shadow 0.2s;
  }
  .card:hover {
    transform: translateY(-3px);
    border-color: rgba(255, 193, 7, 0.45);
    box-shadow: var(--pj-shadow-md);
  }
  .card-img {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 10;
    overflow: hidden;
    background: #EDEEF0;
    display: block;
  }
  .card-img img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .card-timer {
    position: absolute;
    top: 8px;
    left: 8px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: #FFC107;
    color: #111317;
    font-size: 11px;
    font-weight: 700;
    padding: 4px 8px;
    border-radius: 999px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
  }
  .card-favorite {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 36px;
    height: 36px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #2A2E37;
    border-radius: 50%;
    background: rgba(18, 20, 24, 0.82);
    color: #FFFFFF;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
    cursor: pointer;
  }
  .card-favorite[aria-pressed="true"] { color: #FFC107; background: rgba(18, 20, 24, 0.82); }
  .card-favorite svg { display: block; flex: none; }
  .card-body {
    padding: 12px 14px 14px;
    display: grid;
    gap: 8px;
  }
  .card-title {
    font-size: 14px;
    font-weight: 600;
    color: #FFFFFF;
    margin: 0;
    line-height: 1.3;
    text-decoration: none;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .card-info{
    font-size: 10px;
    color: #9CA3AF;
    margin: 0;
  }
  .card-title:hover {
    color: #FFC107;
  }
  .card-prices {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .card-current {
    font-size: 18px;
    font-weight: 800;
    color: #FFFFFF;
    letter-spacing: -0.01em;
  }
  .card-current-secondary {
    font-size: 16px;
    font-weight: 700;
    color: #F5B800;
    letter-spacing: -0.01em;
  }
  .card-initial {
    font-size: 11.5px;
    color: #9CA3AF;
  }
  .card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid #2A2E37;
  }
  .card-bids {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: #9CA3AF;
    font-weight: 500;
    min-width: 0;
    line-height: 1.25;
  }
  .card-bids svg { flex-shrink: 0; }
  .card-bid {
    flex-shrink: 0;
    height: 30px;
    padding: 0 16px;
    font-size: 13px;
    font-weight: 700;
    border-radius: 999px;
  }
`;
