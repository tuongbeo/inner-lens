import { hydrateRoot } from "react-dom/client";

import { PageApp } from "@/app/page-app";
import { resolveRoute } from "@/app/route-manifest";
import "@/styles/globals.css";

const route = resolveRoute(window.location.pathname);
const root = document.getElementById("root");

if (!route || !root) {
  throw new Error(`Cannot hydrate route: ${window.location.pathname}`);
}

hydrateRoot(root, <PageApp pageKey={route.pageKey} locale={route.locale} />, {
  onRecoverableError(error) {
    console.error("React recoverable hydration error", error);
  },
});
