import { describe, expect, it } from "vitest";
import { B2B_INSURER_PAGES, CREDITO_INTENT_PAGES, GARANTIA_INTENT_PAGES } from "../../data/b2bVertical";
import { getMetadataForRoute } from "../seoMetadata";
import { getCanonicalUrl } from "../canonical";

const pages = [...GARANTIA_INTENT_PAGES, ...CREDITO_INTENT_PAGES, ...B2B_INSURER_PAGES];

describe("SEO de Garantia e Crédito", () => {
  it("distingue as modalidades e seguradoras mesmo após os limites do HTML inicial", () => {
    const entries = pages.map(page => getMetadataForRoute(page.path));
    expect(new Set(entries.map(entry => entry?.title)).size).toBe(pages.length);
    expect(new Set(entries.map(entry => entry?.description)).size).toBe(pages.length);
  });

  for (const page of pages) {
    it(`mantém o título principal e o endereço de compartilhamento de ${page.path}`, () => {
      const meta = getMetadataForRoute(page.path);
      expect(meta?.canonical).toBe(getCanonicalUrl(page.path));
      expect(meta?.ogUrl).toBe(meta?.canonical);
      expect(meta?.b2bParent?.childLabel).toBe("navLabel" in page ? page.navLabel : page.insurer);
      expect(meta?.h1).toBe("h1" in page ? page.h1 : `${page.lineLabel} ${page.insurer} com atendimento da Patro Seguros`);
      expect(meta?.socialTitle).not.toMatch(/em Guarulhos \| Patro$/);
    });
  }
});
