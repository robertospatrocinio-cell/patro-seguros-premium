import { describe, expect, it } from "vitest";
import generatedFrota from "../../assets/blog-generated/como-proteger-frota.webp?url";
import { getArticleImage, getArticleImageAlt } from "../blogImages";

describe("capas dos artigos do blog", () => {
  it("usa a capa exclusiva da pauta antes da imagem de frota do catálogo", () => {
    expect(getArticleImage("como-proteger-frota")).toBe(generatedFrota);
  });

  it.each([
    ["taxa-de-administracao-no-consorcio-como-calcular-custo-real", "/images/blog/consorcio-taxa-administracao.jpg", "calculadora"],
    ["usar-consorcio-para-quitar-financiamento-imobiliario-interveniencia-quitante", "/images/blog/consorcio-quitacao-imobiliaria.jpg", "Chaves"],
    ["consorcio-linha-amarela-escavadeiras-retroescavadeiras", "/images/blog/consorcio-linha-amarela.jpg", "Escavadeira"],
    ["consorcio-de-energia-solar-instalar-placas-sem-juros", "/images/blog/consorcio-energia-solar.jpg", "fotovoltaicos"],
  ])("associa a imagem e a descrição à pauta %s", (slug, url, detalhe) => {
    expect(getArticleImage(slug)).toBe(url);
    expect(getArticleImageAlt(slug)).toContain(detalhe);
  });

  it("distingue temas mesmo sem uma capa por artigo", () => {
    expect(getArticleImage("guia-sobre-frota")).not.toBe(getArticleImage("guia-sobre-condominio"));
  });
});
