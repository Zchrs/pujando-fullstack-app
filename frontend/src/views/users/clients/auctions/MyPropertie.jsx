import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Tabs } from "../../../../components/Tabs";
import { resolveAuctionImage } from "../../../../components/AuctionCard";
import { useRealtimeVersion } from "../../../../hooks/useRealtimeVersion";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const money = (n) => "COP " + Number(n || 0).toLocaleString("es-CO");

function AuctionTabList({ items, emptyText, loading, error, retry }) {
  if (error) {
    return (
      <div className="cp-error" role="alert">
        No se pudieron cargar tus subastas. <button onClick={retry}>Reintentar</button>
      </div>
    );
  }
  if (loading) return <p>Cargando subastas…</p>;
  if (!items.length) {
    return (
      <div className="cp-empty">
        {emptyText} <Link to="/auctions">Explorar subastas</Link>
      </div>
    );
  }
  return (
    <div className="cp-activity-list">
      {items.map((item) => (
        <Link key={item.id} to={`/auctions/${item.auctionId}`} className="cp-activity-row">
          <img src={resolveAuctionImage(item)} alt="" />
          <div className="cp-activity-info">
            <strong>{item.title}</strong>
            <small>
              {item.category} · {item.userBids} {item.userBids === 1 ? "puja" : "pujas"}
            </small>
            <span>{money(item.totalCost)}</span>
            {item.standingText && (
              <small className={"cp-standing " + (item.isLeading ? "leading" : "behind")}>
                {item.standingText}
              </small>
            )}
            {item.paymentReference && (
              <small>Referencia: {item.paymentReference}</small>
            )}
          </div>
          <span
            className={
              "cp-status " +
              (item.status === "Ganada"
                ? "won"
                : item.status === "En curso"
                  ? "live"
                  : "")
            }
          >
            {item.status}
          </span>
        </Link>
      ))}
    </div>
  );
}

export const MyPropertie = () => {
  const version = useRealtimeVersion();
  const [myAuctions, setMyAuctions] = useState({
    inProgress: [],
    won: [],
    lost: [],
    rejected: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    const token = localStorage.getItem("tokenUser") || sessionStorage.getItem("tokenUser");
    setError(false);
    axios
      .get(API + "/auctions/me/activity", { headers: { "x-token": token } })
      .then(({ data }) => {
        if (!live) return;
        const grouped = data?.activity?.myAuctions;
        if (grouped) {
          setMyAuctions({
            inProgress: grouped.inProgress || [],
            won: grouped.won || [],
            lost: grouped.lost || [],
            rejected: grouped.rejected || [],
          });
        }
      })
      .catch(() => {
        if (live) setError(true);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [attempt, version]);

  const retry = () => {
    setLoading(true);
    setAttempt((n) => n + 1);
  };

  const tabs = [
    {
      label: "En curso",
      content: (
        <AuctionTabList
          items={myAuctions.inProgress}
          emptyText="No tienes subastas en curso en este momento."
          loading={loading}
          error={error}
          retry={retry}
        />
      ),
    },
    {
      label: "Ganadas",
      content: (
        <AuctionTabList
          items={myAuctions.won}
          emptyText="Aún no tienes subastas ganadas."
          loading={loading}
          error={error}
          retry={retry}
        />
      ),
    },
    {
      label: "Perdidas",
      content: (
        <AuctionTabList
          items={myAuctions.lost}
          emptyText="No tienes subastas perdidas."
          loading={loading}
          error={error}
          retry={retry}
        />
      ),
    },
    {
      label: "Rechazadas",
      content: (
        <AuctionTabList
          items={myAuctions.rejected}
          emptyText="No tienes pujas o pagos rechazados."
          loading={loading}
          error={error}
          retry={retry}
        />
      ),
    },
  ];

  return (
    <section className="cp-panel cp-dashboard">
      <h1>Mis subastas</h1>
      <Tabs tabs={tabs} />
    </section>
  );
};
