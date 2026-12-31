/* eslint-disable react/prop-types */
import { Link, NavLink, useNavigate } from "react-router-dom";
import styled from "styled-components";
import { getImg, scrollTop } from "../../globalActions";
import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { startChecking, startCheckingAdvisor } from "../actions/authActions";
import { NotificationBell } from "./NotificationBell";
import { Avatar } from "./Avatar";

export const Header = () => {
  const user = useSelector((state) => state.auth?.user);
  const advisor = useSelector((state) => state.authAdvisor?.advisor);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(startChecking());
    dispatch(startCheckingAdvisor());
  }, [dispatch]);

  const handleSearchSubmit = (e) => {
    e?.preventDefault?.();
    setMenuOpen(false);
    const q = search.trim();
    if (q) navigate(`/auctions?q=${encodeURIComponent(q)}`);
    else navigate("/auctions");
  };

  const handleLogout = () => {
    localStorage.removeItem("tokenUser");
    localStorage.removeItem("tokenAdvisor");
    window.location.reload();
  };

  return (
    <HeaderWrapper>
      <div className="header">
        <div className="header-logo">
          <Link to="/" onClick={scrollTop} className="header-logo">
            <img src={getImg("svg", "logo", "svg")} alt="" />
          </Link>
        </div>
        <div>
          <nav className="header-nav">
            <NavLink
              to="/auctions"
              className={({ isActive }) =>
                `nav-link${isActive ? " active" : ""}`
              }>
              <span>Explorar</span>
            </NavLink>
            <div className="nav-cats">
              <button type="button" className="nav-link nav-link--btn">
                <span>Categorías</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              <div className="nav-dropdown">
                <Link to="/auctions?category=Tecnología">Tecnología</Link>
                <Link to="/auctions?category=Vehículos">Vehículos</Link>
                <Link to="/auctions?category=Hogar">Hogar</Link>
                <Link to="/auctions?category=Coleccionables">
                  Coleccionables
                </Link>
                <Link to="/auctions?category=Moda">Moda</Link>
              </div>
            </div>
            <NavLink
              to="/faq"
              className={({ isActive }) =>
                `nav-link${isActive ? " active" : ""}`
              }>
              Cómo funciona
            </NavLink>
          </nav>
        </div>
        <div>
          <form className="header-search" onSubmit={handleSearchSubmit}>
            <span className="search-icon">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Buscar artículos o subastas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>
        </div>

        <div className="header-right">
          {user && <NotificationBell audience="client" />}

          {user ? (
            <div className="user-menu">
              <button
                type="button"
                className="icon-btn avatar-btn"
                onClick={() => setMenuOpen((v) => !v)}>
                <Avatar
                  img="default-avatar"
                  avtsmall={true}
                  clas="avatar tumb"
                  userClient={Boolean(user)}
                  userAdvisor={Boolean(!user && advisor)}
                  classWhite="avatar #F5F5F7"
                />
              </button>
              {menuOpen && (
                <div className="user-dropdown">
                  {user && (
                    <Link
                      to="/client/dashboard/profile"
                      onClick={() => setMenuOpen(false)}>
                      Mi perfil
                    </Link>
                  )}
                  {user && (
                    <Link
                      to="/client/dashboard/auctions"
                      onClick={() => setMenuOpen(false)}>
                      Mis subastas
                    </Link>
                  )}
                  {advisor && (
                    <Link
                      to="/advisor/dashboard"
                      onClick={() => setMenuOpen(false)}>
                      Panel asesor
                    </Link>
                  )}
                  <button type="button" onClick={handleLogout}>
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
            <Link
              to="/auth/client/login"
              className="pj-btn pj-btn--primary header-login">
              Ingresar
            </Link>
            <Link
              to="/auth/client/register"
              className="pj-btn pj-btn--outline header-login">
              Registrarme
            </Link>
            </>
          )}

        
          <button
            type="button"
            className="header-menu-toggle"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Menú">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu">
          <form className="mobile-menu-search" onSubmit={handleSearchSubmit}>
            <input aria-label="Buscar subastas" placeholder="Buscar subastas..." value={search}
              onChange={e => setSearch(e.target.value)} />
            <button type="submit">Buscar</button>
          </form>
          <NavLink to="/auctions" onClick={() => setMenuOpen(false)}>
            Explorar
          </NavLink>
          <NavLink to="/auctions" onClick={() => setMenuOpen(false)}>
            Categorías
          </NavLink>
          <NavLink to="/faq" onClick={() => setMenuOpen(false)}>
            Cómo funciona
          </NavLink>
          {!user && (
            <>
            <Link to="/auth/client/login" onClick={() => setMenuOpen(false)}>
              Ingresar
            </Link>
            <Link to="/auth/client/register" onClick={() => setMenuOpen(false)}>
              Registrarme
            </Link>
            </>
          )}
        </div>
      )}
    </HeaderWrapper>
  );
};

const HeaderWrapper = styled.header`
  position: sticky;
  top: 0;
  z-index: 300;
  background: #121418;
  border-bottom: 1px solid #262A33;
  height: 72px;
  display: flex;
  align-items: center;
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
    max-width: 1400px;
    margin: 0 auto;
    padding: 0 24px;
    height: 72px;
  }

  .header-logo {
    display: grid;
    width: 100%;
    padding: 0;
    align-items: center;
    gap: 6px;
    text-decoration: none;
    img {
      width: 100%;
      filter:
          drop-shadow(1px 0 0 #fff)
          drop-shadow(-1px 0 0 #fff);
      ;
    }
  }
  .header-nav {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .nav-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: #FFFFFF;
    font-size: 14px;
    font-weight: 500;
    padding: 8px 10px;
    border-radius: 8px;
    transition: background 0.2s;
    background: transparent;
    border: none;
    cursor: pointer;
    text-decoration: none;
    white-space: nowrap;
  }
  .nav-link:hover {
    background: transparent;
    color: #FFC107;
  }
  .nav-link.active {
    color: var(--pj-yellow);
  }
  .nav-cats {
    position: relative;
  }
  .nav-cats:hover .nav-dropdown {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
  }
  .nav-dropdown {
    position: absolute;
    top: 100%;
    left: 0;
    background: var(--pj-white);
    border: 1px solid var(--pj-border);
    border-radius: 10px;
    padding: 6px;
    min-width: 170px;
    display: grid;
    gap: 2px;
    opacity: 0;
    visibility: hidden;
    transform: translateY(-4px);
    transition: all 0.15s ease;
    box-shadow: var(--pj-shadow-md);
    z-index: 400;
  }
  .nav-dropdown a {
    padding: 8px 12px;
    font-size: 14px;
    color: var(--pj-black);
    border-radius: 6px;
    text-decoration: none;
    transition: background 0.15s;
  }
  .nav-dropdown a:hover {
    background: var(--pj-gray-light);
  }
  .header-search {
    flex: 1;
    max-width: 360px;
    margin: 0 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    background: #1E222A;
    border: 1px solid #2E333D;
    border-radius: 999px;
    padding: 0 14px;
    height: 38px;
  }
  .header-search:focus-within {
    border-color: var(--pj-yellow);
    background: #1E222A;
  }
  .search-icon {
    color: #9CA3AF;
    display: flex;
  }
  .header-search input {
    border: none;
    background: transparent;
    outline: none;
    width: 100%;
    font-size: 13.5px;
    color: var(--pj-black);
  }
  .header-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .notif-btn {
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: 999px;
    border: none;
    background: transparent;
    color: #FFC107;
    display: grid;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    position: relative;
    transition: background 0.2s;
  }
  .notif-btn:hover {
    background: var(--pj-gray-light);
  }
  .notif {
    position: relative;
  }
  .notif-badge {
    position: absolute;
    top: 2px;
    right: 2px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    background: #FFC107;
    color: #111317;
    font-size: 10px;
    font-weight: 700;
    border-radius: 999px;
    display: grid;
    place-items: center;
  }
  .notif-panel {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    width: 280px;
    background: var(--pj-white);
    border: 1px solid var(--pj-border);
    border-radius: 12px;
    padding: 10px;
    box-shadow: var(--pj-shadow-md);
    z-index: 400;
    display: grid;
    gap: 6px;
  }
  .notif-item {
    font-size: 13px;
    color: var(--pj-black);
    padding: 8px 10px;
    border-radius: 8px;
    background: #181B20;
  }
  .avatar-btn {
    width: auto;
    min-width: 36px;
    padding: 2px 10px 2px 4px;
    border: 1px solid #2E333D;
    background: #1E222A;
  }
  .avatar-btn .avatar {
    width: auto;
    height: auto;
    border-radius: 0;
    background: transparent;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .user-menu {
    position: relative;
  }
  .user-dropdown {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    background: var(--pj-white);
    border: 1px solid var(--pj-border);
    border-radius: 10px;
    padding: 6px;
    min-width: 180px;
    display: grid;
    gap: 2px;
    box-shadow: var(--pj-shadow-md);
    z-index: 400;
  }
  .user-dropdown a,
  .user-dropdown button {
    text-align: left;
    padding: 8px 12px;
    font-size: 14px;
    color: var(--pj-black);
    border-radius: 6px;
    background: transparent;
    border: none;
    cursor: pointer;
    width: 100%;
    text-decoration: none;
  }
  .user-dropdown a:hover,
  .user-dropdown button:hover {
    background: var(--pj-gray-light);
  }
  .header-login {
    height: 36px;
    padding: 0 18px;
    font-size: 13.5px;
  }
  .header-publish {
    height: 36px;
    padding: 0 16px;
    font-size: 13.5px;
    font-weight: 700;
  }
  .header-menu-toggle {
    display: none;
  }
  .mobile-menu {
    display: none;
  }

  @media (max-width: 1024px) {
    .header-nav {
      display: none;
    }
    .header-search {
      max-width: 220px;
    }
    .header-menu-toggle {
      display: grid;
      width: 45px;
      height: 45px;
      padding: 5px;
      border: 1px solid var(--pj-border);
      background: var(--pj-white);
      border-radius: 10px;
      cursor: pointer;
      svg{
        margin: auto;
        height: 100%;
      }
    }
  }
  @media (max-width: 640px) {
    .header {
      padding: 0 12px;
      gap: 8px;
    }
        .header-menu-toggle {
      display: grid;
      padding: 5px;
      width: 45px;
      height: 45px;
      border: 1px solid var(--pj-border);
      background: var(--pj-white);
      border-radius: 10px;
      cursor: pointer;
      svg{
        margin: auto;
        width: 100%;
      }
    }
    .header-search {
      display: none;
    }
    .header-login {
      display: none;
    }
    .header-publish {
      padding: 0 12px;
      font-size: 12.5px;
    }
  }
  @media (max-width: 1024px) {
    .mobile-menu {
      display: grid;
      position: fixed;
      top: 72px;
      left: 0;
      right: 0;
      background: var(--pj-white);
      border-bottom: 1px solid var(--pj-border);
      padding: 12px;
      gap: 4px;
      z-index: 290;
      box-shadow: var(--pj-shadow-md);
    }
    .mobile-menu a {
      padding: 10px 12px;
      border-radius: 8px;
      color: var(--pj-black);
      font-size: 15px;
      text-decoration: none;
    }
    .mobile-menu a:hover {
      background: var(--pj-gray-light);
    }
  }
`;
