import { COMPANY } from "@/config/company";

/** Origem oficial, compartilhada com NAP e dados estruturados. */
export const CANONICAL_BASE_URL = COMPANY.dominioCanonico;

/** Sem consultas, fragmentos, barras duplicadas ou barra final (inclusive na raiz). */
export const getCanonicalUrl = (pathname: string): string => {
  let input = pathname || "/";
  if (/^https?:\/\//i.test(input)) {
    try {
      input = new URL(input).pathname;
    } catch {
      input = "/";
    }
  }
  const path = input.split(/[?#]/)[0].toLowerCase()
    .replace(/\/{2,}/g, "/").replace(/^\/+|\/+$/g, "");
  return path ? `${CANONICAL_BASE_URL}/${path}` : CANONICAL_BASE_URL;
};

/** Preserva apenas a consulta declarada pela página, nunca a da navegação. */
export const getCanonicalPathUrl = (pathname: string): string => {
  const canonical = getCanonicalUrl(pathname);
  const path = pathname.split("#", 1)[0];
  const queryStart = path.indexOf("?");
  return queryStart >= 0 && queryStart < path.length - 1
    ? canonical + path.slice(queryStart)
    : canonical;
};
