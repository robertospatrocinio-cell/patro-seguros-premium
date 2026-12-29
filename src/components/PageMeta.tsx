import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { CANONICAL_BASE_URL, getCanonicalPathUrl, getCanonicalUrl } from "@/lib/canonical";
import BreadcrumbSchema from "@/components/BreadcrumbSchema";
import { getGeneratedOgImage } from "@/data/generatedOgImages";

interface PageMetaProps {
  title: string;
  description: string;
  noindex?: boolean;
  /** Missing or removed content must not publish canonical or social metadata. */
  errorPage?: boolean;
  absoluteTitle?: boolean;
  /** Open Graph type: "website" (default) for marketing pages, "article" for blog posts. */
  ogType?: "website" | "article" | "product" | "profile";
  /** Absolute URL to the social-preview image (per-page). Falls back to the sitewide og:image in index.html. */
  ogImage?: string;
  /** Descriptive alt text for the og:image / twitter:image (per-page). Falls back to the sitewide og:image:alt in index.html. */
  ogImageAlt?: string;
  /** URL of the hero image to preload for performance (LCP) */
  preloadImage?: string;
  /** URL of the mobile hero image to preload with media query */
  preloadMobileImage?: string;
  /** Override the canonical URL pathname (with optional query string). Useful for paginated collections. */
  canonicalPath?: string;
  /**
   * Suprime a emissão automática de `<BreadcrumbSchema />` (JSON-LD BreadcrumbList).
   * Use apenas quando a página já emite BreadcrumbList por outro caminho
   * (breadcrumb custom com labels específicos ou templates que já injetam).
   */
  skipBreadcrumb?: boolean;
}

const BASE_URL = CANONICAL_BASE_URL;
const DEFAULT_OG_IMAGE = `${CANONICAL_BASE_URL}/images/og-cover.webp`;
const TITLE_SUFFIX = " | Patro Seguros";
const MAX_TITLE_LENGTH = 70;
const MAX_DESC_LENGTH = 165;

const PageMeta = ({ title, description, noindex = false, errorPage = false, absoluteTitle = false, ogType = "website", ogImage, ogImageAlt, preloadImage, preloadMobileImage, canonicalPath, skipBreadcrumb = false }: PageMetaProps) => {
  const location = useLocation();
  const canonicalUrl = errorPage ? null : canonicalPath !== undefined
    ? getCanonicalPathUrl(canonicalPath)
    : getCanonicalUrl(location.pathname);
  const preventIndexing = noindex || errorPage;

  useEffect(() => {
    // Acrescenta contexto local somente quando ele ainda não está no título.
    let resolvedTitle = title;
    if (title.length < 30 && !absoluteTitle && !title.includes("|") &&
        location.pathname.includes("guarulhos") && !/guarulhos/i.test(title)) {
      resolvedTitle = `${title} em Guarulhos`;
    }
    const shouldAppendBrand =
      !absoluteTitle &&
      !/\bpatro seguros\b|\|\s*patro\s*$/i.test(resolvedTitle) &&
      resolvedTitle.length + TITLE_SUFFIX.length <= MAX_TITLE_LENGTH;
    const fullTitle = shouldAppendBrand ? `${resolvedTitle}${TITLE_SUFFIX}` : resolvedTitle;
    
    // Auto-validation for Title and Description length in development
    if (import.meta.env.DEV) {
      if (fullTitle.length > MAX_TITLE_LENGTH) {
        console.warn(`[SEO Warning] Title too long: "${fullTitle}" (${fullTitle.length}/${MAX_TITLE_LENGTH})`);
      }
      if (description.length > MAX_DESC_LENGTH) {
        console.warn(`[SEO Warning] Description too long in "${location.pathname}": (${description.length}/${MAX_DESC_LENGTH})`);
      }
      if (description.length < 50) {
        console.warn(`[SEO Warning] Description too short in "${location.pathname}": (${description.length} chars)`);
      }
    }

    document.title = fullTitle;

    const setMetaContent = (selector: string, value: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        const match = selector.match(/^meta\[(name|property)="([^"]+)"\]$/);
        if (!match) return;
        el = document.createElement("meta");
        el.setAttribute(match[1], match[2]);
        document.head.appendChild(el);
      }
      el.setAttribute("content", value);
    };

    // Description
    setMetaContent('meta[name="description"]', description);

    // Paginated collections pass canonicalPath so each page self-references.
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalUrl === null) {
      canonical?.remove();
      document.head.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"]').forEach((tag) => tag.remove());
    } else {
      const link = canonical ?? document.createElement('link');
      link.rel = 'canonical';
      link.href = canonicalUrl;
      if (!canonical) document.head.appendChild(link);

      // Restore sitewide properties too when navigating away from an error page.
      setMetaContent('meta[property="og:site_name"]', "Patro Seguros");
      setMetaContent('meta[property="og:locale"]', "pt_BR");
      setMetaContent('meta[property="og:title"]', fullTitle);
      setMetaContent('meta[property="og:description"]', description);
      setMetaContent('meta[property="og:url"]', canonicalUrl);
      setMetaContent('meta[property="og:type"]', ogType);
      const imageSource = ogImage ?? getGeneratedOgImage(location.pathname) ?? DEFAULT_OG_IMAGE;
      const resolvedOgImage = new URL(imageSource, `${BASE_URL}/`).href;
      setMetaContent('meta[property="og:image"]', resolvedOgImage);

      setMetaContent('meta[name="twitter:card"]', 'summary_large_image');
      setMetaContent('meta[name="twitter:title"]', fullTitle);
      setMetaContent('meta[name="twitter:description"]', description);
      setMetaContent('meta[name="twitter:image"]', resolvedOgImage);

      // Reset on every navigation so an earlier page's image description never leaks.
      const resolvedOgImageAlt = ogImageAlt ?? (
        resolvedOgImage === DEFAULT_OG_IMAGE ? "Patro Seguros — Corretora de Seguros" : fullTitle
      );
      setMetaContent('meta[property="og:image:alt"]', resolvedOgImageAlt);
      setMetaContent('meta[name="twitter:image:alt"]', resolvedOgImageAlt);
    }

    // Robots
    // Detecção de preview via sufixo codificado — não expõe nome de plataforma
    // como string literal no bundle público.
    const PREVIEW_SUFFIX = String.fromCharCode(46, 108, 111, 118, 97, 98, 108, 101, 46, 97, 112, 112);
    const DEV_SUFFIX = String.fromCharCode(46, 108, 111, 118, 97, 98, 108, 101, 46, 100, 101, 118);
    const isPreviewHost =
      typeof window !== "undefined" && (window.location.hostname.endsWith(PREVIEW_SUFFIX) || window.location.hostname.endsWith(DEV_SUFFIX));
    // Páginas de formulário: noindex com follow. Preview/dev: bloqueio total.
    // Cria a tag também quando ela não veio no HTML inicial.
    setMetaContent(
      'meta[name="robots"]',
      isPreviewHost ? "noindex, nofollow" : preventIndexing ? "noindex, follow" : "index, follow",
    );

    // Image preloads
    const managePreload = (id: string, href?: string, media?: string) => {
      let link = document.getElementById(id) as HTMLLinkElement;
      if (href) {
        const absoluteHref = new URL(href, window.location.origin).href;
        const existingEquivalent = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"]'))
          .find((candidate) => candidate.id !== id && candidate.href === absoluteHref && (candidate.media || "") === (media || ""));

        if (existingEquivalent) {
          link?.remove();
          return;
        }

        const isNew = !link;
        if (!link) {
          link = document.createElement('link');
          link.id = id;
          link.rel = 'preload';
          link.as = 'image';
          link.fetchPriority = 'high';
        }
        link.href = href;
        if (media) link.media = media;
        else link.removeAttribute('media');
        if (isNew) document.head.appendChild(link);
      } else if (link) {
        link.remove();
      }
    };

    managePreload('dynamic-hero-preload', preloadImage, preloadMobileImage ? '(min-width: 641px)' : undefined);
    managePreload('dynamic-hero-mobile-preload', preloadMobileImage, '(max-width: 640px)');

    // No cleanup required to avoid resetting meta tags during hydration or fast navigation
  }, [title, description, location.pathname, preventIndexing, absoluteTitle, ogType, ogImage, ogImageAlt, preloadImage, preloadMobileImage, canonicalUrl]);

  // Debug point for validation tools — same URL as canonical and social tags.
  if (typeof window !== "undefined") {
    (window as any).__last_canonical = canonicalUrl;
  }


  // Emite BreadcrumbList automaticamente para toda página indexável.
  // A raiz `/` não precisa de breadcrumb (sem hierarquia). Rotas administrativas
  // devem passar `skipBreadcrumb` explicitamente ou usar `noindex`.
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const shouldEmitBreadcrumb = !skipBreadcrumb && !preventIndexing && path !== "/";

  return shouldEmitBreadcrumb ? <BreadcrumbSchema /> : null;
};

export default PageMeta;
