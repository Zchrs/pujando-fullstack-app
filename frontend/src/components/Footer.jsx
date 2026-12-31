import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useRoutesHome } from "../../index";
import { ClientPanelIcon } from "./ClientPanelIcon";
import "./footer.scss";
import { getImg, scrollTop } from "../../globalActions";

const groups = [
  {
    title: "Explorar",
    links: [
      ["Todas las subastas", "/auctions"],
      ["Tecnología", "/auctions?category=Tecnología"],
      ["Vehículos", "/auctions?category=Vehículos"],
      ["Hogar", "/auctions?category=Hogar"],
      ["Moda", "/auctions?category=Moda"],
    ],
  },
  {
    title: "Pujando",
    names: ["about", "mision", "vision", "values", "targets"],
  },
  { title: "Ayuda", names: ["faq", "contact", "pqrs", "coverage"] },
  { title: "Legal", names: ["tyc", "privacy policy", "data treathment"] },
];

export function Footer() {
  const routes = useRoutesHome();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById(decodeURIComponent(hash.slice(1)))
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  function follow(to) {
    const targetHash = to.split("#")[1];
    if (!targetHash) window.scrollTo({ top: 0, behavior: "smooth" });
    else if (
      pathname === to.split("#")[0].replace(/\/$/, "") &&
      hash === "#" + targetHash
    )
      document
        .getElementById(targetHash)
        ?.scrollIntoView({ behavior: "smooth" });
  }
  return (
    <footer className="pj-footer">
      <div className="pj-footer-inner">
        <div className="pj-footer-cta">
          <div>
            <h2>Encuentra tu próxima oportunidad</h2>
            <p>Explora artículos y descubre las subastas disponibles.</p>
          </div>
          <Link
            to="/auctions"
            onClick={() => follow("/auctions")}
            className="pj-footer-cta-link">
            Explorar subastas <ClientPanelIcon name="arrow" size={18} />
          </Link>
        </div>
        <div className="pj-footer-columns">
          <div className="pj-footer-brand">
          <Link to="/" onClick={scrollTop} className="footer-img">
            <img src={getImg("svg", "logo", "svg")} alt="" />
          </Link>
            <div className="pj-footer-socials" aria-label="Redes sociales">
              <a
                href="https://www.instagram.com/gavicinmobiliaria/?hl=es"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle
                    cx="17.5"
                    cy="6.5"
                    r="1"
                    fill="currentColor"
                    stroke="none"
                  />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/share/16XNsfP1W5/"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M14 21v-8h3l.5-3H14V8c0-1 .3-2 2-2h2V3.3c-.7-.2-1.7-.3-2.8-.3C12.3 3 11 4.8 11 7.7V10H8v3h3v8z" />
                </svg>
              </a>
            </div>
          </div>
          {groups.map((group) => {
            const links =
              group.links ||
              group.names
                .map((name) => {
                  const route = routes.find((r) => r.name === name);
                  return route ? [route.text, route.route] : null;
                })
                .filter(Boolean);
            return (
              <nav
                key={group.title}
                aria-label={group.title}
                className="pj-footer-nav">
                <h3>{group.title}</h3>
                {links.map(([label, to]) => (
                  <Link key={to} to={to} onClick={() => follow(to)}>
                    {label}
                  </Link>
                ))}
              </nav>
            );
          })}
        </div>
        <div className="pj-footer-bottom">
          <span>© {new Date().getFullYear()} Pujando</span>
        </div>
      </div>
    </footer>
  );
}
