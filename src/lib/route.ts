import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Hash and path routing for the landing page and its sample flows.
 *
 * Paths stay hash-based (`#/terms`, `#/privacy`, `#/sample/abc123`), so the app
 * works from a static file host with no server rewrites and no full dashboard.
 */
export type Route =
  | { name: "home" }
  | { name: "terms" }
  | { name: "privacy" }
  | { name: "sample"; slug: string }
  | { name: "auth"; sampleRunId: string; sampleSlug: string }
  | { name: "campaign"; sampleRunId: string };

type RouteLocation = Pick<Location, "hash" | "pathname" | "search">;

export function normalizePath(raw: string): string {
  const trimmed = (raw || "/").trim();
  const noHash = trimmed.replace(/^#/, "");
  const withSlash = noHash.startsWith("/") ? noHash : `/${noHash}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, "") : withSlash;
}

export function parseRoute(location: RouteLocation = window.location): Route {
  const rawPath = location.hash.startsWith("#/")
    ? location.hash.slice(1)
    : `${location.pathname}${location.hash.replace(/^#/, "")}`;
  const path = normalizePath(rawPath);

  // Support ?sample=slug, #/sample/slug, and #sample-preview
  const search = new URLSearchParams(location.search);
  const querySample = (search.get("sample") || "").trim();
  if (querySample) return { name: "sample", slug: querySample };

  if (path === "/terms") return { name: "terms" };
  if (path === "/privacy") return { name: "privacy" };
  if (path === "/sample-preview") return { name: "sample", slug: "" };

  const authMatch = path.match(/^\/auth\/([^/]+)\/([^/]+)$/);
  if (authMatch) {
    return {
      name: "auth",
      sampleRunId: decodeURIComponent(authMatch[1]),
      sampleSlug: decodeURIComponent(authMatch[2]),
    };
  }

  const campaignMatch = path.match(/^\/campaign\/([^/]+)$/);
  if (campaignMatch) {
    return { name: "campaign", sampleRunId: decodeURIComponent(campaignMatch[1]) };
  }

  const sampleMatch = path.match(/^\/sample\/(.+)$/);
  if (sampleMatch) {
    try {
      return { name: "sample", slug: decodeURIComponent(sampleMatch[1]) };
    } catch {
      return { name: "sample", slug: sampleMatch[1] };
    }
  }

  return { name: "home" };
}

export function routeTo(route: Route, options?: { keepHash?: string }): string {
  const suffix = options?.keepHash && options.keepHash.startsWith("#") ? options.keepHash : "";
  switch (route.name) {
    case "terms":
      return `/terms${suffix}`;
    case "privacy":
      return `/privacy${suffix}`;
    case "sample":
      return route.slug ? `#/sample/${encodeURIComponent(route.slug)}` : "#sample-preview";
    case "auth":
      return `#/auth/${encodeURIComponent(route.sampleRunId)}/${encodeURIComponent(route.sampleSlug)}`;
    case "campaign":
      return `#/campaign/${encodeURIComponent(route.sampleRunId)}`;
    default:
      return `/${suffix}`;
  }
}

export function navigate(path: string) {
  if (path.startsWith("#/")) {
    window.location.hash = path;
  } else if (path.startsWith("#")) {
    window.location.hash = path;
  } else {
    window.location.pathname = path;
  }
}

/** In-page smooth scroll that also keeps the URL hash shareable. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  if (`#${id}` !== window.location.hash) {
    window.history.replaceState(null, "", `#${id}`);
  }
}

export function useRoute(): Route {
  const pathname = usePathname();
  const [clientRoute, setClientRoute] = useState<Route | null>(null);

  useEffect(() => {
    const update = () => setClientRoute(parseRoute());
    update();
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("popstate", update);
    };
  }, []);

  return (
    clientRoute ??
    parseRoute({
      pathname: pathname || "/",
      search: "",
      hash: "",
    })
  );
}
