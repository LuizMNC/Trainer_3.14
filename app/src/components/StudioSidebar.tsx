"use client";

import React from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { TabId } from "@/lib/studyNavigation";
import styles from "./StudioSidebar.module.css";

interface NavigationItem {
  id: string;
  domain: string;
  label: string;
  targetTab: TabId;
  dataTour: string;
  icon: React.ReactNode;
  badge?: number;
}

const compactLabels: Record<string, string> = {
  ranges: "Ranges",
  biblioteca: "Biblio",
  replayer: "Replay",
  laboratorio: "Lab",
  estatisticas: "Estat.",
};

function StudioMark() {
  return (
    <svg className={styles.mark} viewBox="0 0 256 256" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M128 8 221 98C275 151 208 230 144 184Q146 217 175 242H81Q110 217 112 184C48 230 -19 151 35 98Z
           M65 116Q68 91 96 91H191V112H165V143Q165 157 183 148V168Q141 184 141 146V112H116Q116 146 103 171H77Q93 144 93 112Q81 112 65 116Z"
      />
    </svg>
  );
}

/** Os destinos e as preferências de navegação pertencem ao aplicativo. */
export function StudioSidebar({ items, activeDomain, collapsed, onToggle, onNavigate }: {
  items: NavigationItem[];
  activeDomain: string;
  collapsed: boolean;
  onToggle: () => void;
  onNavigate: (tab: TabId) => void;
}) {
  return (
    <aside
      className={`studio-sidebar ${styles.sidebar}`}
      aria-label="Navegação do TreinerLM"
    >
      <div className={styles.brand}>
        <StudioMark />
        <div className={styles.wordmark}>
          <strong>Treiner<span>LM</span></strong>
          <small>Estúdio de Poker · MTT</small>
        </div>
      </div>

      <nav data-tour="navigation" aria-label="Áreas principais de estudo" className={styles.nav}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            data-tour={item.dataTour}
            aria-current={activeDomain === item.domain ? "page" : undefined}
            aria-label={item.label}
            onClick={() => onNavigate(item.targetTab)}
          >
            {item.icon}
            <span className={styles.label}>{item.label}</span>
            <span className={styles.shortLabel}>{compactLabels[item.id] ?? item.label}</span>
            {item.badge !== undefined && (
              <span className={styles.count}>{item.badge.toLocaleString("pt-BR")}</span>
            )}
          </button>
        ))}
      </nav>

      <button
        type="button"
        className={styles.collapse}
        onClick={onToggle}
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
      >
        {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        <span>{collapsed ? "Expandir menu" : "Recolher menu"}</span>
      </button>
    </aside>
  );
}
