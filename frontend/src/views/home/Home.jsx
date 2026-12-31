/* eslint-disable no-debugger */
import styled from "styled-components";
import { HeroBanner, CategoryList, AuctionSection, ActivityPanel, TestimonialsSection } from "../../../index";
import { useState, useEffect } from "react";

export const Home = () => {
  const [category, setCategory] = useState("");

  useEffect(() => {
    document.title = "Pujando";
  }, []);

  return (
    <HoMe>
      <div className="home">
        <HeroBanner />
        <div className="home-categories">
          <CategoryList value={category} onChange={setCategory} />
        </div>
        <div className="home-main">
          <div className="home-auctions">
            <AuctionSection category={category} />
          </div>
          <ActivityPanel />
        </div>
        <TestimonialsSection />
      </div>
    </HoMe>
  );
};

const HoMe = styled.div`
  display: grid;
  width: 100%;
  background: transparent;
  .home {
    display: grid;
    width: 100%;
    gap: 20px;
  }
  .home-categories {
    width: 100%;
  }
  .home-main {
    display: grid;
    grid-template-columns: 1fr 280px;
    gap: 20px;
    align-items: start;
  }
  .home-auctions {
    min-width: 0;
  }
  @media (max-width: 1100px) {
    .home-main {
      grid-template-columns: 1fr;
    }
  }
`;
