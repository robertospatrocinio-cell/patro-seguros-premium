import { describe, expect, it } from "vitest";
import { getMetadataForRoute } from "../seoMetadata";
import { getArticleImageAlt } from "../blogImages";
import { getCanonicalUrl } from "../canonical";

describe("Identidade das páginas públicas", () => {
  it("distingue a home, as modalidades locais e as centrais editoriais", () => {
    const paths = ["/", "/seguros-guarulhos", "/corretora-de-seguros-em-guarulhos", "/blog", "/perguntas-frequentes-seguros", "/materiais-gratuitos-seguros"];
    const pages = paths.map(path => getMetadataForRoute(path)!);
    for (const key of ["title", "description", "h1"] as const) {
      expect(new Set(pages.map(page => page[key])).size).toBe(paths.length);
    }
    expect(pages[1].h1).toBe("Seguros em Guarulhos por modalidade");
    for (const page of pages) expect(page.ogUrl).toBe(page.canonical);
  });

  it("usa o endereço do artigo e a descrição da capa na prévia", () => {
    const slug = "consorcio-de-energia-solar-instalar-placas-sem-juros";
    const path = `/blog/${slug}`;
    const page = getMetadataForRoute(`${path}/?utm_source=teste`)!;
    const canonical = getCanonicalUrl(path);
    expect(page.ogImageAlt).toBe(getArticleImageAlt(slug));
    expect(page.ogUrl).toBe(canonical);
    expect(page.schema).toMatchObject({
      "@id": `${canonical}#article`, url: canonical, inLanguage: "pt-BR", image: [page.ogImage],
    });
  });
});
