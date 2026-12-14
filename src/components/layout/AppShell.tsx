import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Activity, Database, ShieldCheck } from "lucide-react";
import { AmbientField } from "@/components/effects/AmbientField";
import { AppNav } from "./AppNav";

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__meta">
          <span>
            <span className="site-footer__dot" />
            System online
          </span>
          <span>GLITCH // EXPERIMENTAL ARCADE</span>
          <span>BUILD 0.2.0-rc.1 — RELEASE CANDIDATE 1</span>
        </div>
        <div className="site-footer__meta">
          <span>
            <Database size={11} aria-hidden="true" />
            Local save
          </span>
          <span>
            <ShieldCheck size={11} aria-hidden="true" />
            No account
          </span>
          <span>
            <Activity size={11} aria-hidden="true" />
            WebGL / WASM
          </span>
        </div>
      </div>
    </footer>
  );
}

export function AppShell() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname]);

  return (
    <div className="app">
      <div className="ambient" aria-hidden="true">
        <div className="ambient__grid" />
        <AmbientField />
        <div className="ambient__scan" />
      </div>

      <AppNav />

      <main className="app__main">
        <div className="route" key={location.pathname}>
          <Outlet />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
