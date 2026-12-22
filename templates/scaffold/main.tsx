// Fixed entry point of every generated app. The model never writes this file.
import { Component, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, MemoryRouter, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router";
import app from "./app.config";

const preview = location.protocol === "about:";
const Router = preview ? MemoryRouter : HashRouter;
document.documentElement.dataset.theme = app.theme;
document.title = app.name;
document.documentElement.lang = /[\u0900-\u097F]/.test(app.name + app.routes.map((route) => route.label).join("")) ? "hi" : "en";
const menu = app.routes.filter((route) => !route.path.includes(":"));

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    dispatchEvent(new CustomEvent("maya-crash", { detail: String(error) }));
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="grid gap-3 p-8 text-center">
        <p>यह पेज नहीं खुल पाया। · This page could not open.</p>
        <button type="button" onClick={() => this.setState({ failed: false })} className="mx-auto rounded-lg bg-brand px-4 py-2 text-brand-ink">
          फिर से · Retry
        </button>
      </div>
    );
  }
}

function AddressBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const routes = app.routes.map(({ path, label }) => ({ path, label }));
    parent.postMessage({ source: "maya-preview", type: "route", detail: JSON.stringify({ path: pathname, routes }) }, "*");
  }, [pathname]);
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source !== parent || event.data?.source !== "maya-host" || event.data.type !== "navigate") return;
      const to = String(event.data.detail);
      if (to === "-1" || to === "1") navigate(Number(to));
      else navigate(to);
    };
    addEventListener("message", listen);
    return () => removeEventListener("message", listen);
  }, [navigate]);
  return null;
}

function Notice() {
  const [text, setText] = useState("");
  useEffect(() => {
    const show = (event: Event) => {
      const reason = event instanceof PromiseRejectionEvent ? event.reason : (event as CustomEvent).detail;
      const message = String(reason?.message ?? reason);
      setText(/fetch|network/i.test(message) ? "Internet नहीं चल रहा, save नहीं हुआ। · No connection, nothing was saved." : message);
    };
    addEventListener("unhandledrejection", show);
    addEventListener("maya-problem", show);
    return () => {
      removeEventListener("unhandledrejection", show);
      removeEventListener("maya-problem", show);
    };
  }, []);
  if (!text) return null;
  return (
    <div role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink px-5 py-3 text-sm text-bg shadow-xl">
      <p className="flex-1">{text}</p>
      <button type="button" aria-label="Close" onClick={() => setText("")}>✕</button>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <Router>
    {preview ? <AddressBar /> : <Notice />}
    <div className={`flex min-h-dvh flex-col bg-bg text-ink ${menu.length > 1 ? "has-nav" : ""}`}>
      {menu.length > 1 && (
        <nav aria-label={app.name} className="sticky top-0 z-10 flex items-center gap-1 overflow-x-auto border-b border-line bg-surface/85 px-4 py-3 text-sm font-medium backdrop-blur-xl">
          <span className="mr-auto shrink-0 pr-4 font-display text-lg font-bold tracking-tight">{app.name}</span>
          {menu.map((route) => (
            <NavLink key={route.path} to={route.path} end className={({ isActive }) => `shrink-0 rounded-full px-4 py-2 transition ${isActive ? "bg-brand text-brand-ink" : "text-muted hover:bg-brand-soft hover:text-ink"}`}>{route.label}</NavLink>
          ))}
        </nav>
      )}
      <Routes>
        {app.routes.map((route) => <Route key={route.path} path={route.path} element={<Boundary key={route.path}>{route.element}</Boundary>} />)}
        <Route path="*" element={<Navigate to={app.routes[0].path} replace />} />
      </Routes>
    </div>
  </Router>,
);

if (preview) {
  for (const route of app.routes.slice(1)) {
    const unseen = createRoot(document.createElement("div"));
    unseen.render(<MemoryRouter><Boundary>{route.element}</Boundary></MemoryRouter>);
    setTimeout(() => unseen.unmount(), 1500);
  }
}
