/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";
import { AuctionCard } from "./AuctionCard";
import { BidPurchaseDialog } from "./BidPurchaseDialog";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";

const DEFAULT_AUCTIONS = [
  {
    id: 1,
    title: "Portátil Gamer RTX 4060",
    currentPrice: "COP 1.850.000",
    initialPrice: "COP 1.200.000",
    bids: 12,
    endsAt: "2d 14h",
    category: "Tecnología",
    img: "laptop-rtx",
  },
  {
    id: 2,
    title: "Moto Yamaha FZ 2.0",
    currentPrice: "COP 3.200.000",
    initialPrice: "COP 2.500.000",
    bids: 18,
    endsAt: "1d 08h",
    category: "Vehículos",
    img: "moto-yamaha",
  },
  {
    id: 3,
    title: "Reloj Seiko Automático",
    currentPrice: "COP 950.000",
    initialPrice: "COP 600.000",
    bids: 7,
    endsAt: "3d 12h",
    category: "Coleccionables",
    img: "reloj-seiko",
  },
  {
    id: 4,
    title: "Consola PlayStation 5",
    currentPrice: "COP 1.750.000",
    initialPrice: "COP 1.200.000",
    bids: 14,
    endsAt: "2d 06h",
    category: "Tecnología",
    img: "ps5-consola",
  },
];

const API_BASE =
  import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api";

export const AuctionSection = ({ category, onBidSuccess }) => {
  const version = useRealtimeVersion();
  const [items, setItems] = useState(DEFAULT_AUCTIONS);
  const [bidItemId, setBidItemId] = useState(null);
  const bidItem = items.find((it) => it.id === bidItemId) || null;

  useEffect(() => {
    let active = true;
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
          const filtered = category
            ? DEFAULT_AUCTIONS.filter((a) => a.category === category)
            : DEFAULT_AUCTIONS;
          setItems(filtered);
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
      {shown.length === 0 ? (
        <div className="pj-empty">
          <div className="pj-empty__title">Sin subastas activas</div>
          <div className="pj-empty__text">
            No hay productos disponibles en esta categoría.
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
