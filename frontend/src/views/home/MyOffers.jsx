/* eslint-disable react/prop-types */
import styled from "styled-components";
import { Link } from "react-router-dom";
import { CatalogFavorites } from "./auctions/AuctionCatalog";

export const MyOffers = () => (
  <EmptyPage
    title="Mis ofertas"
    text="Aún no has realizado ofertas. Cuando participes en una subasta, aquí aparecerán tus ofertas activas y ganadas."
  />
);

export const Favorites = CatalogFavorites;

export const ActivityHistory = () => (
  <EmptyPage
    title="Historial de actividad"
    text="Tu actividad reciente aparecerá aquí cuando realices pujas o transacciones en la plataforma."
  />
);

const EmptyPage = ({ title, text }) => (
  <Wrapper>
    <main className="empty-page">
      <div className="pj-empty">
        <div className="pj-empty__title">{title}</div>
        <div className="pj-empty__text">{text}</div>
        <Link to="/" className="pj-btn pj-btn--primary empty-btn">Ir a inicio</Link>
      </div>
    </main>
  </Wrapper>
);

const Wrapper = styled.main`
  min-height: 70vh;
  display: grid;
  place-items: center;
`;
