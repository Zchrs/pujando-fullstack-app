import { useEffect, useState } from "react";
import styled from "styled-components";

/* global __APP_VERSION__ */
const CURRENT_VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "";
const CHECK_INTERVAL_MS = 60_000;

export function DeployUpdateBanner() {
  const [hasUpdate, setHasUpdate] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!CURRENT_VERSION) return;
    let active = true;

    const checkVersion = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.version && String(data.version) !== String(CURRENT_VERSION)) {
          setHasUpdate(true);
        }
      } catch {
        // Ignorar errores transitorios de red al verificar versión
      }
    };

    void checkVersion();
    const timer = setInterval(checkVersion, CHECK_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkVersion();
    };
    window.addEventListener("focus", checkVersion);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", checkVersion);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!hasUpdate || dismissed) return null;

  const handleReload = async () => {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      // Continuar con recarga normal
    }
    window.location.reload();
  };

  return (
    <BannerWrapper role="status" aria-live="polite">
      <div className="deploy-banner__inner">
        <span className="deploy-banner__text">
          Hay una nueva actualización disponible de Pujando.co.
        </span>
        <div className="deploy-banner__actions">
          <button
            type="button"
            className="deploy-banner__btn"
            onClick={handleReload}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
            Actualizar
          </button>
          <button
            type="button"
            className="deploy-banner__close"
            aria-label="Cerrar aviso"
            onClick={() => setDismissed(true)}
          >
            ×
          </button>
        </div>
      </div>
    </BannerWrapper>
  );
}

const BannerWrapper = styled.div`
  width: 100%;
  background: linear-gradient(90deg, #1b1d24 0%, #232016 50%, #1b1d24 100%);
  border-top: 1px solid rgba(255, 193, 7, 0.2);
  border-bottom: 1px solid rgba(255, 193, 7, 0.35);
  color: #f5f5f7;
  z-index: 195;

  .deploy-banner__inner {
    max-width: 1400px;
    margin: 0 auto;
    padding: 8px 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    flex-wrap: wrap;
  }

  .deploy-banner__text {
    font-size: 13.5px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.9);
  }

  .deploy-banner__actions {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .deploy-banner__btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 14px;
    border: 0;
    border-radius: 999px;
    background: #ffc107;
    color: #111318;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s ease, transform 0.15s ease;
  }

  .deploy-banner__btn:hover {
    background: #ffcd38;
    transform: translateY(-1px);
  }

  .deploy-banner__close {
    border: 0;
    background: transparent;
    color: rgba(255, 255, 255, 0.6);
    font-size: 18px;
    line-height: 1;
    padding: 2px 6px;
    cursor: pointer;
  }

  .deploy-banner__close:hover {
    color: #ffffff;
  }
`;
