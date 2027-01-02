import { useId, useRef, useState } from "react";
import PropTypes from "prop-types";
import "./tabs.scss";

export const Tabs = ({ tabs, onTabChange }) => {
  const [activeTab, setActiveTab] = useState(tabs[0]?.label);
  const groupId = useId();
  const buttons = useRef([]);
  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.label === activeTab),
  );
  function select(index, focus = false) {
    const tab = tabs[index];
    if (!tab) return;
    setActiveTab(tab.label);
    onTabChange?.(tab.label);
    if (focus) buttons.current[index]?.focus();
    if (tab.id)
      window.setTimeout(() => {
        document
          .getElementById(tab.id)
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 300);
  }
  function keyDown(e, index) {
    let next;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft")
      next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    select(next, true);
  }
  return (
    <div className="pj-tabs">
      <div className="pj-tabs__list" role="tablist" aria-label="Secciones">
        {tabs.map((tab, index) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            ref={(el) => {
              buttons.current[index] = el;
            }}
            id={groupId + "-tab-" + index}
            aria-controls={groupId + "-panel"}
            aria-selected={index === activeIndex}
            tabIndex={index === activeIndex ? 0 : -1}
            className={
              "pj-tabs__tab" + (index === activeIndex ? " active" : "")
            }
            onKeyDown={(e) => keyDown(e, index)}
            onClick={() => select(index)}>
            <span className="pj-tabs__dot" aria-hidden="true" />
            {tab.label}
          </button>
        ))}
      </div>
      <div
        className="pj-tabs__panel"
        role="tabpanel"
        id={groupId + "-panel"}
        aria-labelledby={groupId + "-tab-" + activeIndex}>
        {tabs[activeIndex]?.content}
      </div>
    </div>
  );
};
Tabs.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      content: PropTypes.node.isRequired,
      id: PropTypes.string,
    }),
  ).isRequired,
  onTabChange: PropTypes.func,
};
