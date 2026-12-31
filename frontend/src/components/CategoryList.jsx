/* eslint-disable react/prop-types */
import styled from "styled-components";

const categories = [
  { key: "Tecnología", label: "Tecnología", icon: "tech" },
  { key: "Vehículos", label: <>Vehículos<br />(Próximamente)</>, icon: "car" },
  { key: "Hogar", label: "Hogar", icon: "home" },
  { key: "Coleccionables", label: "Coleccionables", icon: "collect" },
  { key: "Moda", label: "Moda", icon: "fashion" },
];

const Icon = ({ name }) => {
  const p = {
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  switch (name) {
    case "tech":
      return (
        <svg {...p}>
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M2 20h20" />
        </svg>
      );
    case "car":
      return (
        <svg {...p}>
          <path d="M5 16h14l-1.5-5.5A2 2 0 0 0 15.6 9H8.4a2 2 0 0 0-1.9 1.5L5 16z" />
          <path d="M3 16v2a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h12v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-2" />
          <circle cx="7.5" cy="14" r="1" />
          <circle cx="16.5" cy="14" r="1" />
        </svg>
      );
    case "home":
      return (
        <svg {...p}>
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
        </svg>
      );
    case "collect":
      return (
        <svg {...p}>
          <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
          <path d="M2 9h20" />
          <path d="M12 21L8 9l4-6 4 6-4 12z" />
        </svg>
      );
    case "fashion":
      return (
        <svg {...p}>
          <path d="M12 6a2 2 0 1 0-2-2c0 1.5 2 2 2 3.5L3 16.5A1.5 1.5 0 0 0 4 19h16a1.5 1.5 0 0 0 1-2.5L12 7.5z" />
        </svg>
      );
    default:
      return null;
  }
};

export const CategoryCard = ({ label, icon, active, onClick }) => (
  <button type="button" className={`category-card${active ? " active" : ""}`} onClick={onClick}>
    <span className="category-icon"><Icon name={icon} /></span>
    <span className="category-label">{label}</span>
  </button>
);

export const CategoryList = ({ value, onChange }) => {
  return (
    <CategoryWrapper>
      <div className="categories">
        {categories.map((c) => (
          <CategoryCard
            key={c.key}
            label={c.label}
            icon={c.icon}
            active={value === c.key}
            onClick={() => onChange?.(value === c.key ? "" : c.key)}
          />
        ))}
      </div>
    </CategoryWrapper>
  );
};

const CategoryWrapper = styled.div`
  .categories {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 14px;
  }
  .category-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 14px 12px;
    background: var(--pj-white);
    border: 1px solid var(--pj-border);
    border-radius: 12px;
    box-shadow: var(--pj-shadow-sm);
    cursor: pointer;
    transition: all 0.2s;
    color: #EDEDEF;
  }
  .category-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--pj-shadow-md);
    color: var(--pj-yellow);
    filter: var(--pj-yellow);
  }
  .category-card.active {
    border-color: var(--pj-yellow);
    background: #181B20;
  }
  .category-icon {
    color: #FFC107;
    display: flex;
  }
  .category-card:hover .category-icon {
  color: inherit;
}
  .category-card.active .category-icon {
    color: #FFC107;
  }
  .category-label {
    font-size: 13px;
    font-weight: 600;
  }
  @media (max-width: 900px) {
    .categories { grid-template-columns: repeat(3, 1fr); }
  }
  @media (max-width: 640px) {
    .categories {
      grid-auto-flow: column;
      grid-auto-columns: minmax(105px, 1fr);
      grid-template-columns: none;
      overflow-x: auto;
    }
  }
`;
