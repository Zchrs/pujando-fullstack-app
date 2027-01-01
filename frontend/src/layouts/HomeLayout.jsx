import styled from "styled-components";
import { AppRouter, Footer, Header, } from "../../index";
import { DeployUpdateBanner } from "../components/DeployUpdateBanner";
import { useLocation } from "react-router-dom";

export const HomeLayout = () => {
  const location = useLocation();
  const isHome = location.pathname === "/";
  return (
    <LayoutHome>
      <header className="homelayout-header">
        <Header />
        <DeployUpdateBanner />
      </header>
      <section className="homelayout-content">
        {isHome ? (
          <div className="homelayout-home">
            <div className="homelayout-main">
              <AppRouter />
            </div>
          </div>
        ) : (
          <AppRouter />
        )}
      </section>
      <div className="homelayout-footer">
        <Footer />
      </div>
    </LayoutHome>
  );
};

const LayoutHome = styled.section`
  position: relative;
  display: grid;
  width: 100%;
  min-height: 100vh;
  align-items: start;
  margin: auto;
  font-family: "Inter", "Plus Jakarta Sans", sans-serif;
  background:
    radial-gradient(1100px 520px at 85% -5%, rgba(255, 193, 7, 0.07), transparent 60%),
    radial-gradient(900px 500px at -10% 30%, rgba(255, 193, 7, 0.04), transparent 55%),
    linear-gradient(180deg, #0D0F12 0%, #14161A 100%);
  .homelayout-header {
    display: grid;
    position: sticky;
    top: 0;
    z-index: 200;
    background: #121418;
  }
  .homelayout-content {
    align-items: start;
    display: grid;
    background: transparent;
    min-height: calc(100vh - 72px);
  }
  .homelayout-home {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
    max-width: 1400px;
    margin: 0 auto;
    padding: 20px 100px 70px;
    width: 100%;
    align-items: start;
  }
  .homelayout-sidebar-col {
    background: transparent;
  }

  .homelayout-footer {
    display: grid;
    background: #0B0D10;
  }
  @media (max-width: 900px) {
    .homelayout-home {
      grid-template-columns: 1fr;
      padding: 16px;
      gap: 16px;
    }
  }
`;
