/* eslint-disable react/prop-types */
const paths = {
  home: "M3 11 12 3l9 8v10h-6v-7H9v7H3z",
  gavel: "m4 20 8-8m-3-8 8 8m-5-11 8 8m-14 3 8 8m-9 3h15",
  heart: "M20 5c-3-3-6-2-8 1-2-3-5-4-8-1-5 5 2 12 8 16 6-4 13-11 8-16z",
  box: "m3 7 9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l4 3",
  user: "M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21v-2a8 8 0 0 1 16 0v2",
  check: "m4 12 5 5L20 6", arrow: "M4 12h15m-6-6 6 6-6 6",
  bell: "M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zm5 3h4",
  file: "M6 2h8l5 5v15H6zm8 0v6h5M9 13h7m-7 4h7",
  menu: "M3 6h18M3 12h18M3 18h18", exit: "M10 4H4v16h6m4-12 4 4-4 4m-7-4h11",
  users: "M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM2 21v-2a7 7 0 0 1 14 0v2m1-17a4 4 0 0 1 0 8m2 2a6 6 0 0 1 4 6",
  wallet: "M3 6h17v14H3zM3 6l14-4v4m3 6h-6v5h6",
  chart: "M4 20V4m0 16h17M8 15l4-5 4 3 5-7",
  message: "M3 4h18v13H9l-6 4z",
  settings: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  plus: "M12 4v16M4 12h16"
};
export function ClientPanelIcon({ name, size = 22 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name] || paths.home} />
  </svg>;
}
