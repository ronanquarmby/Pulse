"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

export type TabItem = {
  id: string;
  label: string;
  content: ReactNode;
};

export function Tabs({ tabs, label }: { tabs: TabItem[]; label: string }) {
  const first = tabs[0];
  const [selected, setSelected] = useState(first?.id ?? "");
  const current = tabs.find((tab) => tab.id === selected) ?? first;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.id === selected);
    if (index < 0) return;
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const tab = tabs[next];
    if (!tab) return;
    setSelected(tab.id);
    document.getElementById(`pulse-tab-${tab.id}`)?.focus();
  }

  if (!current) return null;

  return (
    <div>
      <div aria-label={label} className="pulse-tabs" onKeyDown={onKeyDown} role="tablist">
        {tabs.map((tab) => {
          const isSelected = tab.id === current.id;
          return (
            <button
              aria-controls={`pulse-panel-${tab.id}`}
              aria-selected={isSelected}
              className="pulse-tab"
              id={`pulse-tab-${tab.id}`}
              key={tab.id}
              onClick={() => setSelected(tab.id)}
              role="tab"
              tabIndex={isSelected ? 0 : -1}
              type="button"
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        aria-labelledby={`pulse-tab-${current.id}`}
        className="pulse-tab-panel"
        id={`pulse-panel-${current.id}`}
        role="tabpanel"
        tabIndex={0}
      >
        {current.content}
      </div>
    </div>
  );
}
