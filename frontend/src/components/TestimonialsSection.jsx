import { useEffect, useState } from "react";
import axios from "axios";
import styled from "styled-components";
import { PRODUCT_PHOTO_MAP } from "./AuctionCard";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const PAGE_SIZE = 3;

const DEFAULT_TESTIMONIALS = [
  {
    id: "t-1",
    winnerName: "Camila Mendoza",
    city: "Bogotá",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=240&q=80",
    productImage: PRODUCT_PHOTO_MAP["laptop-rtx"],
    productTitle: "Portátil Gamer RTX 4060",
    bidsBought: 28,
    quote:
      "Pujé con varios paquetes pequeños y al final gané la subasta por tener la mayor cantidad de pujas. El portátil llegó sellado y en 48 horas.",
  },
  {
    id: "t-2",
    winnerName: "Andrés Felipe Rojas",
    city: "Medellín",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80",
    productImage: PRODUCT_PHOTO_MAP["moto-yamaha"],
    productTitle: "Moto Yamaha FZ 2.0",
    bidsBought: 42,
    quote:
      "El pago por Bold se aprobó al instante y pude seguir mis pujas en vivo. Fue transparente de principio a fin y ya estoy estrenando moto.",
  },
  {
    id: "t-3",
    winnerName: "Valentina Ospina",
    city: "Cali",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=240&q=80",
    productImage: PRODUCT_PHOTO_MAP["ps5-consola"],
    productTitle: "Consola PlayStation 5",
    bidsBought: 19,
    quote:
      "Participé como invitada sin complicaciones, mis pujas quedaron confirmadas de inmediato y recibí la consola con garantía original.",
  },
];

export const TestimonialsSection = () => {
  const version = useRealtimeVersion();
  const [items, setItems] = useState(DEFAULT_TESTIMONIALS);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    axios
      .get(`${API}/testimonials`, { params: { page, limit: PAGE_SIZE } })
      .then(({ data }) => {
        if (!active) return;
        const list = Array.isArray(data.testimonials) ? data.testimonials : [];
        const p = data.pagination;
        if (list.length > 0) {
          setItems(list);
          setTotalPages(Math.max(1, Number(p?.totalPages || 1)));
          if (p?.page && p.page !== page) setPage(p.page);
        } else if (page === 1) {
          setItems(DEFAULT_TESTIMONIALS);
          setTotalPages(1);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, version]);

  const canPrev = page > 1 && !loading;
  const canNext = page < totalPages && !loading;

  return (
    <Wrapper aria-label="Testimonios de ganadores">
      <div className="tm-head">
        <div className="tm-title-wrap">
          <span className="tm-bar" aria-hidden="true" />
          <div>
            <h2 className="tm-title">Ganadores y testimonios</h2>
            <span className="tm-subtitle">Quienes acumularon más pujas ya disfrutan sus premios</span>
          </div>
        </div>

      </div>

      <div className={`tm-slider${loading ? " is-loading" : ""}`}>
        <div className="tm-grid" key={page}>
          {items.map((t) => {
            const initial = (t.winnerName || "G").charAt(0).toUpperCase();
            return (
              <article className="tm-card" key={t.id}>
                <div className="tm-photo">
                  <img src={t.productImage} alt={t.productTitle} loading="lazy" />
                  {Number(t.bidsBought) > 0 && (
                    <span className="tm-badge">Ganador · {t.bidsBought} pujas</span>
                  )}
                </div>

                <div className="tm-body">
                  <div className="tm-product">{t.productTitle}</div>
                  <p className="tm-quote">“{t.quote}”</p>
                  <div className="tm-winner">
                    {t.avatar ? (
                      <img className="tm-avatar" src={t.avatar} alt={t.winnerName} loading="lazy" />
                    ) : (
                      <span className="tm-avatar-fallback">{initial}</span>
                    )}
                    <div>
                      <strong className="tm-name">{t.winnerName}</strong>
                      {t.city && <span className="tm-city">{t.city}</span>}
                    </div>
                  </div>
                </div>
                
              </article>
            );
          })}
        </div>
      </div>
        <div className="tm-controls" aria-label="Controles del slider de testimonios">
          <button
            type="button"
            className="tm-nav-btn"
            aria-label="Testimonios anteriores"
            disabled={!canPrev}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <span className="tm-page-indicator">{page} / {totalPages}</span>
          <button
            type="button"
            className="tm-nav-btn"
            aria-label="Siguientes testimonios"
            disabled={!canNext}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

      {totalPages > 1 && (
        <div className="tm-dots" role="tablist" aria-label="Páginas de testimonios">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={n === page}
              aria-label={`Página ${n}`}
              className={`tm-dot${n === page ? " active" : ""}`}
              disabled={loading}
              onClick={() => setPage(n)}
            />
          ))}
        </div>
      )}
    </Wrapper>
  );
};

const Wrapper = styled.section`
  display: grid;
  gap: 14px;
  .tm-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .tm-title-wrap {
    margin-top: 50px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .tm-bar {
    width: 4px;
    height: 36px;
    border-radius: 4px;
    background: #FFC107;
  }
  .tm-title {
    font-size: 19px;
    font-weight: 800;
    color: #FFFFFF;
    margin: 0;
  }
  .tm-subtitle {
    font-size: 13px;
    color: #9CA3AF;
  }
  .tm-controls {
    margin: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .tm-nav-btn {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1px solid #2A2E37;
    background: #1E222A;
    color: #9CA3AF;
    display: grid;
    place-items: center;
    cursor: pointer;
    padding: 0;
    transition: background 0.15s, border-color 0.15s;
  }
  .tm-nav-btn:hover:not(:disabled) {
    background: #1E222A;
    border-color: rgba(255, 193, 7, 0.5);
    color: #FFC107;
  }
  .tm-nav-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .tm-page-indicator {
    font-size: 12.5px;
    font-weight: 600;
    color: #9CA3AF;
    min-width: 36px;
    text-align: center;
  }
  .tm-slider {
    overflow: hidden;
    transition: opacity 0.2s ease;
  }
  .tm-slider.is-loading {
    opacity: 0.65;
  }
  .tm-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
    animation: tmSlideIn 0.25s ease;
  }
  @keyframes tmSlideIn {
    from {
      opacity: 0;
      transform: translateX(12px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
  .tm-card {
    background: #181B20;
    border: 1px solid #2A2E37;
    border-radius: 16px;
    box-shadow: var(--pj-shadow-sm);
    overflow: hidden;
    display: grid;
    grid-template-rows: auto 1fr;
  }
  .tm-photo {
    position: relative;
    aspect-ratio: 16 / 9;
    background: var(--pj-gray-light);
    overflow: hidden;
  }
  .tm-photo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .tm-badge {
    position: absolute;
    bottom: 8px;
    left: 8px;
    background: rgba(13, 15, 18, 0.82);
    border: 1px solid rgba(255, 193, 7, 0.35);
    color: #F5B800;
    font-size: 11px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 999px;
  }
  .tm-body {
    padding: 14px;
    display: grid;
    gap: 10px;
    align-content: space-between;
  }
  .tm-product {
    font-size: 13px;
    font-weight: 700;
    color: #F5B800;
  }
  .tm-quote {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.5;
    font-style: italic;
    color: #D1D5DB;
  }
  .tm-winner {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-top: 10px;
    border-top: 1px solid #262A33;
  }
  .tm-avatar,
  .tm-avatar-fallback {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 2px solid #FFC107;
    flex-shrink: 0;
  }
  .tm-avatar {
    object-fit: cover;
  }
  .tm-avatar-fallback {
    display: grid;
    place-items: center;
    background: #FFC107;
    color: #111317;
    font-weight: 800;
    font-size: 15px;
  }
  .tm-winner > div {
    display: grid;
    gap: 1px;
  }
  .tm-name {
    font-size: 13.5px;
    color: #FFFFFF;
  }
  .tm-city {
    font-size: 12px;
    color: #9CA3AF;
  }
  .tm-dots {
    display: flex;
    justify-content: center;
    gap: 6px;
  }
  .tm-dot {
    width: 8px;
    height: 8px;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: #1E222A;
    cursor: pointer;
    transition: width 0.2s, background 0.2s;
  }
  .tm-dot.active {
    width: 22px;
    background: #FFC107;
  }
  @media (max-width: 1024px) {
    .tm-grid {
      grid-template-columns: 1fr;
    }
  }
`;
