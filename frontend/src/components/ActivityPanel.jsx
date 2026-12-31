import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import axios from "axios";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";

const API = (import.meta.env.VITE_APP_API_URL || "/api").replace(/\/$/, "");

export function ActivityPanel() {
  const version = useRealtimeVersion();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    axios
      .get(API + "/auctions/activity/recent")
      .then(({ data: result }) => {
        if (active) {
          setData(result);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [version, attempt]);

  return (
    <PanelWrapper>
      <div className="panel">
        <h3>Actividad reciente</h3>
        <div className="sales-total" aria-live="polite">
          <span>Pujas vendidas</span>
          <strong>
            {data ? Number(data.totalSoldBids).toLocaleString("es-CO") : "—"}
          </strong>
        </div>
        {error && (
          <p role="alert">
            No se pudo actualizar la actividad.{" "}
            <button onClick={() => setAttempt((n) => n + 1)}>Reintentar</button>
          </p>
        )}
        {!data && !error && <p>Cargando actividad…</p>}
        {data && !data.activities.length && (
          <p>Aún no hay ventas de pujas confirmadas.</p>
        )}
        <div className="sales-list">
          {data?.activities.map((activity) => (
            <Link key={activity.id} to={"/auctions/" + activity.auctionId}>
              <span className="sale-quantity">
                {Number(activity.quantity).toLocaleString("es-CO")}
              </span>
              <span>
                <strong>{activity.title}</strong>
                <small>
                  {activity.quantity === 1 ? "Puja vendida" : "Pujas vendidas"}{" "}
                  · {new Date(activity.soldAt).toLocaleString("es-CO")}
                </small>
              </span>
            </Link>
          ))}
        </div>
        <Link className="panel-all" to="/auctions">
          Ver subastas <span aria-hidden="true">→</span>
        </Link>
      </div>
    </PanelWrapper>
  );
}

const PanelWrapper = styled.aside`
  width: 280px;
  .panel {
    display: grid;
    gap: 14px;
    padding: 16px;
    background: #181b20;
    border: 1px solid #2a2e37;
    border-radius: 16px;
  }
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #ffffff;
  }
  p {
    margin: 0;
    font-size: 13px;
    color: #9ca3af;
  }
  .sales-total {
    display: grid;
    gap: 3px;
    padding: 14px;
    border-radius: 12px;
    background: #1e222a;
    color: #9ca3af;
    span {
      font-size: 13px;
      font-weight: 600;
      color: var(--primary);
    }
    strong {
        font-size: 28px;
        line-height: 1.2;
        color: var(--tertiary);
      }
  }
  .sales-list {
    display: grid;
    gap: 10px;
  }
  .sales-list a {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #ffffff;
    text-decoration: none;
    padding-bottom: 10px;
    border-bottom: 1px solid #262a33;
  }
  .sales-list a:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .sales-list a > span:last-child {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  .sales-list strong {
    font-size: 13px;
    overflow-wrap: anywhere;
  }
  .sales-list small {
    font-size: 11px;
    color: #9ca3af;
  }
  .sale-quantity {
    display: grid;
    place-items: center;
    min-width: 32px;
    height: 32px;
    padding: 0 4px;
    border-radius: 8px;
    background: #ffc107;
    color: #111317;
    font-size: 12px;
    font-weight: 800;
    flex-shrink: 0;
  }
  .panel-all {
    display: block;
    padding: 10px 12px;
    border-radius: 10px;
    background: #1e222a;
    border: 1px solid #2a2e37;
    color: #ededef;
    text-align: center;
    font-size: 13px;
    font-weight: 650;
    text-decoration: none;
    transition:
      border-color 0.2s,
      color 0.2s;
  }
  .panel-all:hover {
    border-color: rgba(255, 193, 7, 0.5);
    color: #ffc107;
  }
  @media (max-width: 1100px) {
    width: 100%;
  }
`;
