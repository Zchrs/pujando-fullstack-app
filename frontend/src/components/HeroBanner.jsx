/* eslint-disable react/prop-types */
import { useState } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";

const SLIDES = [
  {
    badgeTop: "SUBASTAS",
    badgeBottom: "DESTACADAS",
    tagline: "¡No las dejes pasar!",
    img: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80",
  },
  {
    badgeTop: "OFERTAS",
    badgeBottom: "EN VIVO",
    tagline: "¡Puja y gana hoy!",
    img: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=900&q=80",
  },
  {
    badgeTop: "NUEVOS",
    badgeBottom: "INGRESOS",
    tagline: "¡Oportunidades únicas!",
    img: "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80",
  },
];

export const HeroBanner = () => {
  const [slideIdx, setSlideIdx] = useState(0);
  const slide = SLIDES[slideIdx];

  return (
    <BannerWrapper>
      <div className="banner">
        <div className="banner-left">
          <h1 className="banner-title">
            Encuentra, Puja y <span className="banner-gana">Gana.</span>
          </h1>
          <p className="banner-subtitle">
            Descubre las mejores subastas y haz la mejor oferta
          </p>
          <div>
            <Link to="/auctions" className="pj-btn pj-btn--primary banner-cta">
              <span>Explorar subastas</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </Link>
          </div>
        </div>

        <div className="banner-right">
          <div className="banner-angle" />
          <div className="banner-promo">
            <span className="promo-tag">{slide.badgeTop}</span>
            <span className="promo-tag promo-tag--second">{slide.badgeBottom}</span>
            <span className="promo-sub">{slide.tagline}</span>
          </div>
          <div className="banner-photo-wrap">
            <img
              src={slide.img}
              alt="Subastas destacadas"
              className="banner-img"
            />
          </div>
        </div>

        <div className="banner-dots" role="tablist" aria-label="Diapositivas">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              className={`banner-dot${i === slideIdx ? " active" : ""}`}
              onClick={() => setSlideIdx(i)}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </BannerWrapper>
  );
};

const BannerWrapper = styled.section`
  .banner {
    position: relative;
    display: grid;
    grid-template-columns: 1.08fr 0.92fr;
    align-items: center;
    background: #181B20;
    border: 1px solid #2A2E37;
    border-radius: 16px;
    box-shadow: var(--pj-shadow-sm);
    height: 230px;
    overflow: hidden;
    @media(max-width: 680px) {
      height: fit-content;
    }
  }
  .banner-left {
    display: grid;
    gap: 14px;
    align-content: center;
    padding: 32px 24px 32px 36px;
    z-index: 2;
  }
  .banner-title {
    font-size: 36px;
    line-height: 1.12;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #FFFFFF;
    margin: 0;
  }
  .banner-gana {
    color: #F5B800;
  }
  .banner-subtitle {
    font-size: 15.5px;
    color: #9CA3AF;
    margin: 0;
  }
  .banner-cta {
    height: 40px;
    padding: 0 22px;
    font-size: 14px;
    font-weight: 700;
    background: var(--primary); color: #111317;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  }
  .banner-cta:hover {
    background: #F5B800;
  }
  .banner-right {
    position: relative;
    height: 100%;
    min-height: 230px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    overflow: hidden;
  }
  .banner-angle {
    position: absolute;
    inset: 0;
    background: linear-gradient(125deg, #2A2307 0%, var(--primary) 40%, var(--primary) 100%);
    clip-path: polygon(14% 0, 100% 0, 100% 100%, 0% 100%);
    z-index: 1;
  }
  .banner-promo {
    position: relative;
    z-index: 3;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    margin-left: 16%;
    margin-right: auto;
    transform: rotate(-5deg);
  }
  .promo-tag {
    background: #121418;
    color: var(--tertiary);
    font-size: 18px;
    font-weight: 900;
    font-style: italic;
    letter-spacing: 0.03em;
    padding: 4px 14px;
    border-radius: 6px;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.20);
  }
  .promo-tag--second {
    color: var(--primary);
    margin-left: 8px;
  }
  .promo-sub {
    color: var(--secondary);
    font-size: 13px;
    font-weight: 700;
    font-style: italic;
    margin-left: 12px;
    text-shadow: 0 1px 0 rgba(0, 0, 0, 0.45);
  }
  .banner-photo-wrap {
    position: relative;
    z-index: 2;
    width: 48%;
    height: 100%;
    min-height: 230px;
    overflow: hidden;
    clip-path: polygon(16% 0, 100% 0, 100% 100%, 0% 100%);
  }
  .banner-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .banner-dots {
    position: absolute;
    bottom: 12px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 6px;
    z-index: 4;
  }
  .banner-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    border: none;
    padding: 0;
    background: rgba(255, 193, 7, 0.22);
    cursor: pointer;
    transition: all 0.2s;
  }
  .banner-dot.active {
    width: 18px;
    background: var(--primary);
  }

  @media (max-width: 960px) {
    .banner {
      grid-template-columns: 1fr;
    }
    .banner-left {
      padding: 24px 20px 32px;
    }
    .banner-title {
      font-size: 28px;
    }
    .banner-right {
      min-height: 180px;
    }
    .banner-angle {
      clip-path: none;
    }
    .banner-photo-wrap {
      min-height: 180px;
    }
  }
`;
