/* eslint-disable react/prop-types */
import { useState } from "react";
import { normalizeAuctionImageUrl, resolveAuctionImage } from "./AuctionCard";
import "./auctionDetail.scss";

export function AuctionDetail({ item, onBid, favorite = false, onFavorite }) {
  const [selected, setSelected] = useState(0);
  if (!item) return <p>Subasta no disponible.</p>;
  const images = item.images?.length
    ? item.images.map(normalizeAuctionImageUrl)
    : [resolveAuctionImage(item)];
  const image = images[selected] || images[0];
  const price = item.plan?.articlePrice;
  const money = (n) => "COP " + Number(n).toLocaleString("es-CO");
  return (
    <div className="auction-detail-content">
      <div className="auction-detail-gallery">
        <img
          className="auction-detail-main-image"
          src={image}
          alt={item.title || item.name || "Producto"}
        />
        {images.length > 1 && (
          <div className="auction-detail-thumbs">
            {images.map((url, i) => (
              <button
                type="button"
                key={url}
                aria-label={`Ver imagen ${i + 1}`}
                aria-pressed={selected === i}
                onClick={() => setSelected(i)}>
                <img src={url} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <section className="auction-detail-info">
        <span>{item.category || "Subasta"}</span>
        <h1>{item.title || item.name}</h1>
        <section className="auction-detail-description" aria-label="Descripción del producto">
          <h2>Descripción del producto</h2>
          <p>{String(item.description || "").trim() || "Aún no se ha agregado una descripción para este producto."}</p>
        </section>
        <div className="auction-detail-stats">
          <p>
            Precio comercial{" "}
            <strong>
              {price ? money(price) : item.initialPrice || item.price || "—"}
            </strong>
          </p>
          <p>
            Pujas vendidas <strong>{item.soldBids ?? 0}</strong>
          </p>
          <p>
            Pujas restantes <strong>{item.remainingBids ?? "—"}</strong>
          </p>
        </div>
        <div className="auction-detail-actions">
          <button
            type="button"
            disabled={item.status === "closed"}
            onClick={() => onBid?.(item)}>
            Pujar
          </button>
          {onFavorite && (
            <button type="button" aria-pressed={favorite} onClick={onFavorite}>
              {favorite ? "Quitar de favoritos" : "Agregar a favoritos"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
