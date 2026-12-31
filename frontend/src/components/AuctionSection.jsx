/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";
import { AuctionCard } from "./AuctionCard";
import { BidPurchaseDialog } from "./BidPurchaseDialog";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";

const API_BASE =
  import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api";

export const AuctionSection = ({ category, onBidSuccess }) => {
  const version = useRealtimeVersion();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bidItemId, setBidItemId] = useState(null);
  const bidItem = items.find((it) => it.id === bidItemId) || null;

  useEffect(() => {
    let active = true;
    setLoading(true);
    const url = category
      ? `${API_BASE}/auctions?category=${encodeURIComponent(category)}`
      : `${API_BASE}/auctions`;

    axios
      .get(url)
      .then((res) => {
        if (active && Array.isArray(res.data?.auctions)) {
          setItems(res.data.auctions);
        }
      })
      .catch(() => {
        if (active) {
          setItems([]);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [category, version]);

  useEffect(() => {
    const socketUrl = API_BASE.replace(/\/api\/?$/, "");
    const socket = io(socketUrl, { transports: ["websocket", "polling"] });
    socket.on("bid:placed", ({ auction }) => {
      if (!auction) return;
      setItems((prev) =>
        prev.map((it) => (it.id === auction.id ? { ...it, ...auction } : it)),
      );
    });
    socket.on("auction:created", ({ auction }) => {
      if (auction && (!category || auction.category === category))
        setItems((prev) => [
          auction,
          ...prev.filter((it) => it.id !== auction.id),
        ]);
    });
    socket.on("auction:updated", ({ auction }) => {
      if (!auction) return;
      setItems((prev) =>
        prev.map((it) => (it.id === auction.id ? { ...it, ...auction } : it)),
      );
    });
    return () => socket.disconnect();
  }, [category]);

  const updateBid = (auction) => {
    setItems((prev) => prev.map((it) => (it.id === auction.id ? auction : it)));
    if (auction.status === "closed") onBidSuccess?.([]);
  };

  const shown = items.slice(0, 8);

  return (
    <SectionWrapper>
      <div className="section-head">
        <div className="section-title-wrap">
          <span className="section-bar" aria-hidden="true" />
          <h2 className="section-title">Subastas que están en marcha</h2>
        </div>
        <Link to="/auctions" className="section-all">
          Ver todas
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </Link>
      </div>
      {!loading && shown.length === 0 ? (
        <div className="pj-empty">
          <div className="pj-empty__icon" aria-hidden="true">
            <svg
              width="44"
              height="44"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
          </div>
          <div className="pj-empty__title">Aún no hay subastas</div>
          <div className="pj-empty__text">
            Cuando se publiquen nuevas subastas aparecerán aquí.
          </div>
        </div>
      ) : (
        <div className="section-grid">
          {shown.map((it) => (
            <AuctionCard key={it.id} item={it} onBid={(item) => setBidItemId(item.id)} />
          ))}
        </div>
      )}
      {bidItem && (
        <BidPurchaseDialog
          item={bidItem}
          onClose={() => setBidItemId(null)}
          onUpdate={updateBid}
        />
      )}
    </SectionWrapper>
  );
};

const SectionWrapper = styled.section`
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
  }
  .section-title-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .section-bar {
    width: 4px;
    height: 22px;
    border-radius: 4px;
    background: #FFC107;
  }
  .section-title {
    font-size: 19px;
    font-weight: 800;
    color: #FFFFFF;
    margin: 0;
  }
  .section-all {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 13.5px;
    font-weight: 600;
    color: #FFC107;
    text-decoration: none;
  }
  .section-all:hover {
    text-decoration: underline;
  }
  .section-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
  .pj-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 44px 20px;
    border-radius: 14px;
    border: 1px dashed rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.03);
    gap: 10px;
  }
  .pj-empty__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 68px;
    height: 68px;
    border-radius: 50%;
    background: rgba(255, 193, 7, 0.1);
    color: #FFC107;
    margin-bottom: 4px;
  }
  .pj-empty__title {
    font-size: 16px;
    font-weight: 700;
    color: #FFFFFF;
  }
  .pj-empty__text {
    font-size: 13.5px;
    color: rgba(255, 255, 255, 0.65);
  }
  @media (max-width: 1200px) {
    .section-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  @media (max-width: 640px) {
    .section-grid {
      grid-template-columns: 1fr;
    }
  }
`;
