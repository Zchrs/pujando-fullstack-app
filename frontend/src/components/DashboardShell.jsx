import { useState } from "react";
import { useLocation } from "react-router-dom";

export function DashboardShell({ navigation, title, children }) {
  const { pathname } = useLocation();
  const [openPath, setOpenPath] = useState(null);
  const open = openPath === pathname;
  return <section className="dashboard-shell">
    <div className="dashboard-shell__bar">
      <span>{title || "Panel"}</span>
      <button type="button" aria-expanded={open} aria-controls="dashboard-navigation"
        onClick={() => setOpenPath(open ? null : pathname)}>
        {open ? "Cerrar menú" : "Menú"}
      </button>
    </div>
    <aside id="dashboard-navigation" className={"dashboard-shell__sidebar" + (open ? " is-open" : "")}>
      {navigation}
    </aside>
    <main className="dashboard-shell__content">
      {title && <h1 className="dashboard-shell__title">{title}</h1>}
      {children}
    </main>
  </section>;
}
