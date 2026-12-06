import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode
} from "react";

export interface RouterLocation {
  pathname: string;
  search: string;
  hash: string;
}

export interface NavigateOptions {
  replace?: boolean;
}

export type NavigateFn = (to: string, options?: NavigateOptions) => void;

interface RouterContextValue {
  location: RouterLocation;
  navigate: NavigateFn;
}

interface ParamsContextValue {
  params: Record<string, string | undefined>;
}

const RouterContext = createContext<RouterContextValue | null>(null);
const ParamsContext = createContext<ParamsContextValue>({ params: {} });

function readWindowLocation(): RouterLocation {
  if (typeof window === "undefined") {
    return { pathname: "/", search: "", hash: "" };
  }
  return {
    pathname: window.location.pathname || "/",
    search: window.location.search || "",
    hash: window.location.hash || ""
  };
}

function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  return path.endsWith("/") && path.length > 1 ? path.slice(0, -1) : path;
}

interface MatchResult {
  params: Record<string, string | undefined>;
  score: number;
}

export function matchRoutePattern(
  pattern: string,
  pathname: string
): MatchResult | null {
  if (pattern === "*") {
    return { params: {}, score: 1 };
  }

  const normalizedPattern = normalizePath(pattern);
  const normalizedPath = normalizePath(pathname);

  if (normalizedPattern === "/" && normalizedPath === "/") {
    return { params: {}, score: 100 };
  }

  const patternParts = normalizedPattern.split("/").filter(Boolean);
  const pathParts = normalizedPath.split("/").filter(Boolean);

  if (patternParts.length !== pathParts.length) {
    return null;
  }

  const params: Record<string, string | undefined> = {};
  let score = 10;

  for (let i = 0; i < patternParts.length; i += 1) {
    const pSeg = patternParts[i];
    const aSeg = pathParts[i];
    if (pSeg.startsWith(":")) {
      const key = pSeg.slice(1);
      try {
        params[key] = decodeURIComponent(aSeg);
      } catch {
        params[key] = aSeg;
      }
      score += 2;
    } else if (pSeg === aSeg) {
      score += 5;
    } else {
      return null;
    }
  }

  return { params, score };
}

export function BrowserRouter({ children }: { children: ReactNode }): ReactElement {
  const [location, setLocation] = useState<RouterLocation>(() =>
    readWindowLocation()
  );

  useEffect(() => {
    const onPopState = () => {
      setLocation(readWindowLocation());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback<NavigateFn>((to, options) => {
    if (typeof window === "undefined") return;
    if (options?.replace) {
      window.history.replaceState(null, "", to);
    } else {
      window.history.pushState(null, "", to);
    }
    setLocation(readWindowLocation());
    if (!to.includes("#")) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, []);

  const value = useMemo(
    () => ({
      location,
      navigate
    }),
    [location, navigate]
  );

  return (
    <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
  );
}

export interface RouteProps {
  path: string;
  element: ReactNode;
}

export function Route(_props: RouteProps): ReactElement | null {
  return null;
}

export function Routes({ children }: { children: ReactNode }): ReactElement | null {
  const { location } = useRouterContext();
  const childList = Array.isArray(children) ? children : [children];

  let bestMatch: {
    element: ReactNode;
    params: Record<string, string | undefined>;
    score: number;
  } | null = null;

  for (const child of childList) {
    if (!child || typeof child !== "object" || !("props" in child)) {
      continue;
    }
    const routeProps = (child as ReactElement<RouteProps>).props;
    if (!routeProps || typeof routeProps.path !== "string") {
      continue;
    }
    const matched = matchRoutePattern(routeProps.path, location.pathname);
    if (matched && (!bestMatch || matched.score > bestMatch.score)) {
      bestMatch = {
        element: routeProps.element,
        params: matched.params,
        score: matched.score
      };
    }
  }

  if (!bestMatch) {
    return null;
  }

  return (
    <ParamsContext.Provider value={{ params: bestMatch.params }}>
      {bestMatch.element}
    </ParamsContext.Provider>
  );
}

export interface LinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  to: string;
  replace?: boolean;
}

export function Link({
  to,
  replace,
  onClick,
  target,
  children,
  ...rest
}: LinkProps): ReactElement {
  const { navigate } = useRouterContext();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      target === "_blank" ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    if (/^https?:\/\//i.test(to)) {
      return;
    }
    e.preventDefault();
    navigate(to, { replace });
  };

  return (
    <a href={to} target={target} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}

function useRouterContext(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error("Router hooks must be used within <BrowserRouter>");
  }
  return ctx;
}

export function useNavigate(): NavigateFn {
  return useRouterContext().navigate;
}

export function useLocation(): RouterLocation {
  return useRouterContext().location;
}

export function useParams<
  T extends Record<string, string | undefined> = Record<string, string | undefined>
>(): T {
  return useContext(ParamsContext).params as T;
}
