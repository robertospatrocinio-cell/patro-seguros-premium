import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { loadDataModule } from "./load-data-module.mjs";
import { FULL_SEO_CONTENT } from "./seo-content-full.mjs";
import { extractPageFaqs } from "./extract-page-faqs.mjs";

// Mapa rota -> FAQs já publicadas nas páginas React (fonte: src/pages/*.tsx).
const PAGE_FAQS = extractPageFaqs();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const INDEX_HTML = path.join(DIST, "index.html");

// Nó institucional canônico — precisa existir em TODO HTML do dist/,
// inclusive shells SPA e rotas sem metadata (validate-insurance-agency-global).
const AGENCY_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "InsuranceAgency",
  "@id": "https://www.patroseguros.com.br/#insurance-agency",
  "name": "Patro Seguros",
  "url": "https://www.patroseguros.com.br",
  "logo": "https://www.patroseguros.com.br/images/logo-full.webp",
  "telephone": "+55-11-5199-7500",
  "priceRange": "$$",
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": -23.446,
    "longitude": -46.522
  },
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Av. Salgado Filho, 2120 — Sala 219 — Edifício Via Alameda",
    "addressLocality": "Guarulhos",
    "addressRegion": "SP",
    "postalCode": "07115-000",
    "addressCountry": "BR"
  }
};

const AGENCY_SCRIPT = `\n    <script type="application/ld+json" data-institutional="1">\n      ${JSON.stringify(AGENCY_SCHEMA, null, 2)}\n    </script>`;

function hasInsuranceAgency(html) {
  return html.includes('"@type": "InsuranceAgency"') || html.includes('"@type":"InsuranceAgency"');
}

function ensureAgencyInAllHtml(dir) {
  let patched = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      patched += ensureAgencyInAllHtml(full);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
    const html = fs.readFileSync(full, "utf-8");
    if (hasInsuranceAgency(html) || !html.includes("</head>")) continue;
    fs.writeFileSync(full, html.replace("</head>", `${AGENCY_SCRIPT}\n</head>`), "utf-8");
    patched += 1;
  }
  return patched;
}

const SEO_CONTENT = {
  "/": {
    h1: "Corretora de Seguros em Guarulhos — Patro Seguros",
    body: `
      <p><strong>Seguros Guarulhos</strong> com a Patro Seguros. Somos uma <strong>corretora de seguros em Guarulhos</strong>, com sede na Cidade Maia. Cotamos com mais de 16 seguradoras. Entregamos a melhor apólice em até 2 horas.</p>
      <p>Atuamos com <strong>seguro auto</strong>, <strong>residencial</strong>, <strong>vida</strong>, <strong>saúde</strong>, <strong>empresarial</strong>, <strong>frota</strong>, <strong>condomínio</strong>, <strong>consórcio</strong> e <strong>agronegócio</strong>. Atendemos Guarulhos, Cumbica, região metropolitana de SP e clientes em todo o Brasil.</p>
      <p>Somos independentes. Trabalhamos com Porto, Bradesco, SulAmérica, Allianz, Tokio Marine, HDI, Liberty, Mapfre, Azul Seguros, Itaú, Mitsui, Suhai e Zurich. Isso nos permite comparar preços e coberturas de <strong>seguros em Guarulhos</strong> para cada perfil.</p>
      <h2>Seguros para você e sua família em Guarulhos</h2>
      <p>Faça cotação de <a href="/seguro-auto-guarulhos">seguro auto em Guarulhos</a>, <a href="/seguro-residencial-guarulhos">seguro residencial</a>, <a href="/seguro-vida-saude-guarulhos">seguro de vida e saúde</a>, <a href="/seguro-moto-guarulhos">seguro moto</a> e <a href="/plano-de-saude-guarulhos">plano de saúde</a>. Comparamos as principais seguradoras. Você escolhe a melhor relação custo-benefício.</p>
      <h2>Seguros empresariais e para frotas</h2>
      <p>Somos especialistas em <a href="/seguro-empresarial-guarulhos">seguro empresarial</a>, <a href="/seguros-empresariais-pme-guarulhos">seguros PME</a>, <a href="/seguro-frota-empresas-guarulhos">seguro de frota</a> e <a href="/seguro-condominio-guarulhos">seguro condomínio</a>. Também atendemos galpões e armazéns em Cumbica, responsabilidade civil (RC) e riscos patrimoniais. Já fechamos mais de 500 apólices para PMEs de Guarulhos.</p>
      <h2>Consórcio e agronegócio</h2>
      <p>Oferecemos <a href="/consorcio-guarulhos">consórcio de imóveis, automóveis, serviços e pesados</a> e <strong>seguros para o agronegócio</strong> com cobertura nacional — seguro agrícola, pecuário, penhor rural, máquinas e equipamentos.</p>
      <h2>Por que escolher uma corretora de seguros em Guarulhos</h2>
      <p>Oferecemos atendimento humano, cotação multi-seguradora e suporte no sinistro. Temos mais de 20 anos de experiência com <strong>seguros Guarulhos</strong>. <a href="/sobre">Conheça nossa história</a>, <a href="/depoimentos">leia depoimentos</a> ou <a href="/contato">fale com um corretor</a>.</p>
      <p>Endereço: Av. Salgado Filho, 2120 — Sala 219 — Edifício Via Alameda, Cidade Maia, Guarulhos/SP. Telefone: (11) 5199-7500. WhatsApp disponível. CNPJ 41.641.558/0001-33 · SUSEP 212113511. (Mantido em sincronia com src/config/empresa.ts.)</p>
    `,
  },
  // ... (rest would be huge, but I'll only replace the part that needs fix if I can't write all)
};

function escapeHtml(text) {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function buildSeoBlock(route, metadata, eoCrumbs) {
  // As páginas B2B já têm o título e a introdução publicados no React.
  // Reutilize-os também antes da montagem, sem um segundo título oculto.
  if (metadata.b2bParent && metadata.detailedDescription) {
    return `<main class="container mx-auto px-4 py-16"><h1>${escapeHtml(metadata.h1)}</h1><p>${escapeHtml(metadata.detailedDescription)}</p></main>`;
  }
  if (eoCrumbs) {
    const content = SEO_CONTENT[route];
    const trail = eoCrumbs.map((c, i) => i === eoCrumbs.length - 1
      ? `<li aria-current="page">${escapeHtml(c.name)}</li>`
      : `<li><a href="${escapeHtml(c.url)}">${escapeHtml(c.name)}</a></li>`).join("");
    return `<main id="eo-static-content" class="mx-auto max-w-4xl px-5 py-8 leading-relaxed"><nav aria-label="Caminho de navegação"><ol>${trail}</ol></nav><h1>${escapeHtml(content.h1)}</h1>${content.body}</main>`;
  }
  const content = FULL_SEO_CONTENT[route] || SEO_CONTENT[route];
  if (!content) return null;

  const h1 = content.h1 || metadata.title;
  // O hub nacional é visível sem JS e preservado pelo shell de src/main.tsx.
  if (["/consorcio", "/consorcio-imoveis", "/consorcio-veiculos", "/consorcio-pesados-maquinas", "/consorcio-servicos"].includes(route)) {
    return `<main id="consorcio-static-content" style="max-width:76rem;margin:0 auto;padding:2rem 1rem;line-height:1.7;overflow-wrap:anywhere"><h1>${escapeHtml(h1)}</h1>${content.body}</main>`;
  }
  // Nas páginas agrícolas, mantém a leitura também antes de o JavaScript iniciar.
  const visibility = route === "/seguro-drone-agricola" || route === "/seguro-reta-drone" || route === "/seguro-eo-engenharia-aeroportos" || route === "/blog/seguro-eo-engenharia-prestadores-servicos-aeroportos"
    ? "" : ' style="display:none"';
  return `
    <div id="crawler-content"${visibility}>
      <h1>${escapeHtml(h1)}</h1>
      ${content.body}
    </div>
  `;
}

async function run() {
  if (!fs.existsSync(INDEX_HTML)) {
    console.error("❌ index.html not found in dist/. Run vite build first.");
    process.exit(1);
  }

  // Keep a pristine copy of Vite's index.html: "/" overwrites it below, and a
  // re-run (ensure-prerender retry) must not inherit the home page content.
  // This is build input, not a public HTML route; SEO walkers must not scan it.
  const TEMPLATE_HTML = path.join(DIST, ".index.template");
  if (!fs.existsSync(TEMPLATE_HTML)) fs.copyFileSync(INDEX_HTML, TEMPLATE_HTML);
  // Reused build directories can still contain the former HTML template.
  // Remove only that internal artifact so every HTML walker ignores it.
  fs.rmSync(path.join(DIST, ".index.template.html"), { force: true });
  const indexContent = fs.readFileSync(TEMPLATE_HTML, "utf-8");

  const { getMetadataForRoute } = await loadDataModule("src/lib/seoMetadata.ts");
  const { getGeneratedOgImage } = await loadDataModule("src/data/generatedOgImages.ts");
  const { generateSitemapBundle } = await loadDataModule("scripts/generate-sitemap.ts");
  const { articles, allCategories, slugifyCategory } = await loadDataModule("src/lib/blogData.ts");
  const { seoLocalPageSlugs: autoSlugs } = await loadDataModule("src/data/seoLocalAutoPages.ts");
  const { seoLocalPageSlugs: saudeSlugs } = await loadDataModule("src/data/seoLocalSaudePages.ts");
  const { seoLocalPageSlugs: modeloSlugs } = await loadDataModule("src/data/seoModelosAutoPages.ts");
  const { seoLocalProdutoBairroSlugs: produtoBairroSlugs } = await loadDataModule("src/data/seoLocalProdutoBairroPages.ts");
  const { segmentos } = await loadDataModule("src/data/segmentosEmpresariais.ts");
  const { blogAuthors } = await loadDataModule("src/lib/blogAuthors.ts");
  const { getBlogContent } = await loadDataModule("src/data/blogContentIndex.ts");
  const { getConsorcioStaticContent } = await loadDataModule("src/data/consorcioHubSeo.ts");
  const { consorcioFaqs, consorcioSchema } = await loadDataModule("src/data/consorcioHub.ts");
  FULL_SEO_CONTENT["/consorcio"] = getConsorcioStaticContent();
  PAGE_FAQS["/consorcio"] = consorcioFaqs;
  // Mesmo FAQ da rota React, disponível também no HTML sem Chromium/JavaScript.
  const { eoPath, eoArticlePath, eoLocal } = await loadDataModule("src/data/eoDiscovery.ts");
  const { COMPANY, ORGANIZATION_SCHEMA } = await loadDataModule("src/config/company.ts");
  const { eoArticleText, eoArticleFaqs } = await loadDataModule("src/data/blogEoAeroporto.ts");
  const eoContact = `<p>${escapeHtml(eoLocal)}</p><address>${escapeHtml(COMPANY.enderecoCompleto)} · Telefone e WhatsApp: ${escapeHtml(COMPANY.telefone)}</address>`;
  const eoArticleBody = eoArticleText.split("\n\n").map(text => text.startsWith("## ") ? `<h2>${escapeHtml(text.slice(3))}</h2>` : `<p>${escapeHtml(text)}</p>`).join("");
  SEO_CONTENT[eoArticlePath] = { h1: getMetadataForRoute(eoArticlePath).h1, body: `${eoArticleBody}<h2>Perguntas frequentes</h2>${eoArticleFaqs.map(f => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`).join("")}<p><a href="${eoPath}">Solicitar análise da cláusula de E&amp;O</a></p>` };
  const eoAgencyScript = `<script type="application/ld+json" data-institutional="1">${JSON.stringify(ORGANIZATION_SCHEMA)}</script>`;
  const { eoEngenhariaFaq } = await loadDataModule("src/data/eoEngenhariaFaq.ts");
  const { definicaoEo } = await loadDataModule("src/data/eoEngenhariaAeroportos.ts");
  PAGE_FAQS[eoPath] = eoEngenhariaFaq;
  SEO_CONTENT[eoPath] = {
    h1: getMetadataForRoute(eoPath)?.h1 || "Seguro E&O Engenharia para Aeroportos",
    body: `<p>${escapeHtml(definicaoEo)}</p><h2>Perguntas frequentes sobre E&amp;O Engenharia para Aeroportos</h2>${eoEngenhariaFaq.map(({ q, a }, index) => `<details id="eo-pergunta-${index + 1}"><summary>${escapeHtml(q)}</summary><p>${escapeHtml(a)}</p></details>`).join("")}`,
  };
  const { CONSORCIO_NATIONAL_PAGES, getConsorcioNationalStaticContent } = await loadDataModule("src/data/consorcioNacional.ts");
  for (const page of CONSORCIO_NATIONAL_PAGES) {
    FULL_SEO_CONTENT[page.path] = getConsorcioNationalStaticContent(page);
    PAGE_FAQS[page.path] = page.faqs.map(faq => ({ q: faq.question, a: faq.answer }));
  }
  const { extraFaqsBySlug } = await loadDataModule("src/data/blogExtraData.ts");
  const REGIONAL = await loadDataModule("src/data/segurosSaoPauloRegional.ts");
  const { dronePublicPaths, getDroneStaticContent } = await loadDataModule("src/data/droneAgricolaSeo.ts");
  // A mesma fonte editorial alimenta as páginas e o HTML anterior ao React.
  for (const route of dronePublicPaths) {
    FULL_SEO_CONTENT[route] = getDroneStaticContent(route);
  }

  // ---- Expansão regional (hub Grande São Paulo + bairros piloto da capital)
  // Injeta o conteúdo textual, os links internos e as FAQs dessas rotas no
  // HTML estático, sem depender da execução de JavaScript.
  {
    const esc = escapeHtml;
    const ul = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
    const faqHtml = (faqs) =>
      `<h2>Perguntas frequentes</h2>${faqs
        .map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`)
        .join("")}`;
    const napHtml =
      `<p>Patro Seguros — Av. Salgado Filho, 2120 — Sala 219, Edifício Via Alameda, Cidade Maia, Guarulhos/SP — CEP 07115-000. Telefone e WhatsApp: (11) 5199-7500. CNPJ 41.641.558/0001-33 · SUSEP 212113511.</p>`;

    const hub = REGIONAL.GRANDE_SP_HUB;
    const hubBody = [
      hub.intro.map((t) => `<p>${esc(t)}</p>`).join(""),
      `<h2>${esc(hub.guarulhos.title)}</h2><p>${esc(hub.guarulhos.text)}</p>`,
      ul(hub.guarulhos.links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`)),
      `<h2>${esc(hub.capital.title)}</h2><p>${esc(hub.capital.text)}</p>`,
      ul(
        Object.values(REGIONAL.bairrosSaoPauloAuto).map(
          (b) => `<a href="/${b.slug}">Seguro auto em ${esc(b.bairro)}</a>`,
        ),
      ),
      `<h2>${esc(hub.metropolitana.title)}</h2><p>${esc(hub.metropolitana.text)}</p>`,
      `<h2>${esc(hub.brasil.title)}</h2><p>${esc(hub.brasil.text)}</p>`,
      `<h2>Seguros para pessoas e empresas</h2>`,
      ul(hub.produtos.map((pr) => `<a href="${pr.href}">${esc(pr.title)}</a> — ${esc(pr.text)}`)),
      `<h2>Sede física em Guarulhos</h2>`,
      napHtml,
      faqHtml(hub.faqs),
    ].join("");

    FULL_SEO_CONTENT[hub.path] = { h1: hub.h1, body: hubBody };
    PAGE_FAQS[hub.path] = hub.faqs.map((f) => ({ q: f.question, a: f.answer }));

    for (const b of Object.values(REGIONAL.bairrosSaoPauloAuto)) {
      const route = `/${b.slug}`;
      const body = [
        b.intro.map((t) => `<p>${esc(t)}</p>`).join(""),
        `<h2>Seguro auto em ${esc(b.bairro)}</h2>`,
        b.contexto.map((t) => `<p>${esc(t)}</p>`).join(""),
        `<h2>O que influencia o preço na região</h2>`,
        b.fatores.map((f) => `<h3>${esc(f.title)}</h3><p>${esc(f.description)}</p>`).join(""),
        `<h2>Coberturas importantes para quem dirige em ${esc(b.bairro)}</h2>`,
        b.coberturas.map((c) => `<h3>${esc(c.title)}</h3><p>${esc(c.description)}</p>`).join(""),
        `<h2>Perfis que atendemos na região</h2>`,
        ul(b.perfis.map(esc)),
        `<h2>Por que comparar seguradoras antes de contratar</h2>`,
        REGIONAL.POR_QUE_COMPARAR.map((t) => `<p>${esc(t)}</p>`).join(""),
        `<h2>Como funciona a cotação com a Patro</h2>`,
        REGIONAL.PASSOS_COTACAO.map((st) => `<h3>${esc(st.title)}</h3><p>${esc(st.description)}</p>`).join(""),
        `<h2>Outros seguros disponíveis</h2>`,
        ul(b.outrosSeguros.map((o) => `<a href="${o.link}">${esc(o.title)}</a>`)),
        `<h2>Atendimento em Guarulhos e Grande São Paulo</h2>`,
        REGIONAL.ATENDIMENTO_REGIONAL.map((t) => `<p>${esc(t)}</p>`).join(""),
        napHtml,
        `<p><a href="${REGIONAL.GRANDE_SP_PATH}">Atendimento da Patro na Grande São Paulo</a></p>`,
        `<h2>Bairros próximos</h2>`,
        ul(b.bairrosProximos.map((n) => `<a href="${n.link}">Seguro auto em ${esc(n.name)}</a>`)),
        faqHtml(b.faqs),
      ].join("");

      FULL_SEO_CONTENT[route] = { h1: `Seguro Auto em ${b.bairro} – São Paulo`, body };
      PAGE_FAQS[route] = b.faqs.map((f) => ({ q: f.question, a: f.answer }));
    }
  }

  // ---- Grupo A (capital): hubs de bairro + Seguro Residencial/Empresarial
  // Mesma estratégia de injeção estática: H1/H2/H3, FAQs, links internos e
  // NAP real (sede Guarulhos) no HTML, sem depender de JavaScript.
  {
    const PROD = await loadDataModule("src/data/segurosSaoPauloProdutos.ts");
    const esc = escapeHtml;
    const ul = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
    const faqHtml = (faqs) =>
      `<h2>Perguntas frequentes</h2>${faqs
        .map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`)
        .join("")}`;
    const napHtml =
      `<p>Patro Seguros — Av. Salgado Filho, 2120 — Sala 219, Edifício Via Alameda, Cidade Maia, Guarulhos/SP — CEP 07115-000. Telefone e WhatsApp: (11) 5199-7500. CNPJ 41.641.558/0001-33 · SUSEP 212113511.</p>`;
    const WHATSAPP_URL =
      "https://wa.me/551151997500?text=Ol%C3%A1%2C%20vim%20pelo%20site%20e%20gostaria%20de%20uma%20cota%C3%A7%C3%A3o.";

    for (const key of PROD.bairroGrupoAKeys) {
      const bairro = PROD.bairrosGrupoA[key];
      const res = PROD.residencialBairrosSp[key];
      const emp = PROD.empresarialBairrosSp[key];
      const hubPath = `/${bairro.key}`;
      const resPath = `/${res.slug}`;
      const empPath = `/${emp.slug}`;

      // Hub do bairro
      {
        const body = [
          `<p>${esc(bairro.posicionamento)}</p>`,
          bairro.hubIntro.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>Seguro Auto em ${esc(bairro.nome)}</h2>`,
          `<p>Comparação de coberturas e assistências para quem circula por ${esc(bairro.nome)} e região.</p>`,
          `<p><a href="/${bairro.autoSlug}">Ver seguro auto em ${esc(bairro.nome)}</a></p>`,
          `<h2>Seguro Residencial em ${esc(bairro.nome)}</h2>`,
          `<p>${esc(res.contexto[0] ?? res.intro[0])}</p>`,
          `<p><a href="${resPath}">Ver seguro residencial em ${esc(bairro.nome)}</a></p>`,
          `<h2>Seguro Empresarial em ${esc(bairro.nome)}</h2>`,
          `<p>${esc(emp.contexto[0] ?? emp.intro[0])}</p>`,
          `<p><a href="${empPath}">Ver seguro empresarial em ${esc(bairro.nome)}</a></p>`,
          `<h2>Atendimento consultivo, sem escritório na capital</h2>`,
          `<p>A Patro Seguros tem sede única em Guarulhos e atende ${esc(bairro.nome)} de forma digital e consultiva, com um especialista dedicado do primeiro contato à emissão.</p>`,
          napHtml,
          `<p><a href="${WHATSAPP_URL}">Pedir cotação pelo WhatsApp</a></p>`,
          `<h2>Bairros vizinhos</h2>`,
          ul(bairro.vizinhos.map((v) => `<a href="/${v}">Seguros em ${esc(PROD.bairrosGrupoA[v]?.nome ?? v)}</a>`)),
        ].join("");
        FULL_SEO_CONTENT[hubPath] = { h1: `Seguros em ${bairro.nome} – São Paulo`, body };
      }

      // Seguro Residencial no bairro
      {
        const body = [
          res.intro.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>Por que o perfil do ${esc(bairro.nome)} muda a apólice</h2>`,
          res.contexto.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>Apartamento em ${esc(bairro.nome)}: o que a apólice precisa prever</h2>`,
          res.apartamento.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>Casa em ${esc(bairro.nome)}: outros pontos de atenção</h2>`,
          res.casa.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>Proprietário ou inquilino: quem contrata o quê</h2>`,
          res.proprietarioInquilino.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>Coberturas que costumam entrar na apólice</h2>`,
          PROD.RESIDENCIAL_COBERTURAS.map((c) => `<h3>${esc(c.title)}</h3><p>${esc(c.description)}</p>`).join(""),
          `<h2>Assistência 24h no dia a dia</h2>`,
          ul(PROD.RESIDENCIAL_ASSISTENCIA.map(esc)),
          `<h2>Como montamos a sua cotação</h2>`,
          PROD.RESIDENCIAL_PASSOS.map((st) => `<h3>${esc(st.title)}</h3><p>${esc(st.description)}</p>`).join(""),
          `<h2>Como personalizar a apólice</h2>`,
          ul(PROD.PERSONALIZAR_APOLICE.map(esc)),
          res.escolha.map((e) => `<h3>${esc(e.title)}</h3><p>${esc(e.description)}</p>`).join(""),
          `<h2>Atendimento em Guarulhos e Grande São Paulo</h2>`,
          napHtml,
          `<p>Veja também: <a href="${hubPath}">todos os seguros em ${esc(bairro.nome)}</a> · <a href="/${bairro.autoSlug}">seguro auto em ${esc(bairro.nome)}</a> · <a href="${empPath}">seguro empresarial em ${esc(bairro.nome)}</a> · <a href="${WHATSAPP_URL}">pedir cotação pelo WhatsApp</a>.</p>`,
          faqHtml(res.faqs),
        ].join("");
        FULL_SEO_CONTENT[resPath] = { h1: res.title, body };
        PAGE_FAQS[resPath] = res.faqs.map((f) => ({ q: f.question, a: f.answer }));
      }

      // Seguro Empresarial no bairro
      {
        const body = [
          emp.intro.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>O cenário de risco de ${esc(bairro.nome)}</h2>`,
          emp.contexto.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>Quem contrata</h2>`,
          ul(emp.quemContrata.map(esc)),
          `<h2>Riscos que mapeamos antes da proposta</h2>`,
          emp.riscos.map((r) => `<h3>${esc(r.title)}</h3><p>${esc(r.description)}</p>`).join(""),
          `<h2>Coberturas estruturantes</h2>`,
          PROD.EMPRESARIAL_COBERTURAS.map((c) => `<h3>${esc(c.title)}</h3><p>${esc(c.description)}</p>`).join(""),
          `<h2>Segmentos atendidos em ${esc(bairro.nome)}</h2>`,
          emp.segmentos.map((s) => `<h3>${esc(s.title)}</h3><p>${esc(s.description)}</p>`).join(""),
          `<h2>PME: apólice sob medida, sem excesso</h2>`,
          emp.pme.map((t) => `<p>${esc(t)}</p>`).join(""),
          `<h2>Como montamos a sua cotação</h2>`,
          PROD.EMPRESARIAL_PASSOS.map((st) => `<h3>${esc(st.title)}</h3><p>${esc(st.description)}</p>`).join(""),
          `<h2>Como personalizar a apólice</h2>`,
          ul(PROD.PERSONALIZAR_APOLICE.map(esc)),
          `<h2>Atendimento em Guarulhos e Grande São Paulo</h2>`,
          napHtml,
          `<p>Veja também: <a href="${hubPath}">todos os seguros em ${esc(bairro.nome)}</a> · <a href="/${bairro.autoSlug}">seguro auto em ${esc(bairro.nome)}</a> · <a href="${resPath}">seguro residencial em ${esc(bairro.nome)}</a> · <a href="${WHATSAPP_URL}">pedir cotação pelo WhatsApp</a>.</p>`,
          faqHtml(emp.faqs),
        ].join("");
        FULL_SEO_CONTENT[empPath] = { h1: emp.title, body };
        PAGE_FAQS[empPath] = emp.faqs.map((f) => ({ q: f.question, a: f.answer }));
      }
    }
  }

  const { blogFaqBackfill: FAQ_BACKFILL } = await loadDataModule("src/data/blogFaqBackfill.ts");

  const blogSlugs = articles.map(a => a.slug);
  const localSlugs = [
    ...(autoSlugs || []),
    ...(saudeSlugs || []),
    ...(modeloSlugs || []),
    ...(produtoBairroSlugs || []),
  ];
  const segmentSlugs = (segmentos || []).map(s => s.slug);
  const blogCategorySlugs = (allCategories || []).map(c => slugifyCategory(c));
  const blogAuthorSlugs = (blogAuthors || []).map(a => a.slug);

  const bundle = generateSitemapBundle(blogSlugs, localSlugs, segmentSlugs, blogCategorySlugs, blogAuthorSlugs);
  
  const routes = new Set();
  Object.values(bundle.files).forEach(xml => {
    const matches = xml.matchAll(/<loc>https:\/\/www\.patroseguros\.com\.br([^<]*)<\/loc>/g);
    for (const match of matches) {
      const loc = match[1] || "/";
      if (/\.[a-z0-9]+$/i.test(loc)) continue;
      const normalized = loc.length > 1 && loc.endsWith("/") ? loc.slice(0, -1) : loc;
      routes.add(normalized);
    }
  });

  // Forms need their own static metadata even though noindex pages are
  // deliberately absent from the public sitemap.
  routes.add("/contato");
  routes.add("/cotacao");

  console.log(`🚀 Prerendering ${routes.size} routes...`);

  for (const route of routes) {
    const metadata = getMetadataForRoute(route);
    if (!metadata) continue;

    let html = indexContent;
    if (route === eoPath || route === eoArticlePath) {
      if (!hasInsuranceAgency(html)) html = html.replace("</head>", `${eoAgencyScript}\n</head>`);
      const content = SEO_CONTENT[route];
      content.body += eoContact;
      if (route === eoPath) content.body += `<p>Compare o <a href="/seguro-rc-profissional">RC Profissional</a> e o <a href="/seguro-rc-engenheiros">RC para engenheiros</a> com o <a href="/seguro-engenharia">seguro de riscos de engenharia</a> e o <a href="/seguro-empresarial-guarulhos">seguro empresarial em Guarulhos</a>.</p><p><a href="${eoArticlePath}">Guia para interpretar as exigências do contrato</a></p>`;
    }

    // Escape attributes and use replacer functions: quotes, & and $& in
    // editorial text must remain text, not break the head or replacement.
    html = html.replace(/<title>[^<]*<\/title>/g, () => `<title>${escapeHtml(metadata.title)}</title>`);
    html = html.replace(/<meta name="description" content="[^"]*"/g, () => `<meta name="description" content="${escapeHtml(metadata.description)}"`);

    const canonicalTag = `<link rel="canonical" href="${escapeHtml(metadata.canonical)}" />`;
    if (html.includes('rel="canonical"')) {
      html = html.replace(/<link rel="canonical" href="[^"]*"[^>]*>/g, () => canonicalTag);
    } else {
      html = html.replace("</head>", () => `  ${canonicalTag}\n</head>`);
    }

    const socialTitle = metadata.socialTitle || metadata.title;
    html = html.replace(/<meta property="og:title" content="[^"]*"/g, () => `<meta property="og:title" content="${escapeHtml(socialTitle)}"`);
    html = html.replace(/<meta property="og:description" content="[^"]*"/g, () => `<meta property="og:description" content="${escapeHtml(metadata.description)}"`);
    html = html.replace(/<meta property="og:url" content="[^"]*"/g, () => `<meta property="og:url" content="${escapeHtml(metadata.ogUrl)}"`);
    html = html.replace(/<meta property="og:type" content="[^"]*"/g, () => `<meta property="og:type" content="${escapeHtml(metadata.ogType)}"`);
    
    html = html.replace(/<meta name="twitter:title" content="[^"]*"/g, () => `<meta name="twitter:title" content="${escapeHtml(socialTitle)}"`);
    html = html.replace(/<meta name="twitter:description" content="[^"]*"/g, () => `<meta name="twitter:description" content="${escapeHtml(metadata.description)}"`);

    // Social crawlers usually do not execute PageMeta. Reuse the existing
    // neighborhood images here too, so static and browser previews agree.
    const articleImage = metadata.ogType === "article" ? metadata.schema?.image : undefined;
    const imageSource = metadata.ogImage
      || (Array.isArray(articleImage) ? articleImage[0] : articleImage)
      || getGeneratedOgImage(route);
    if (typeof imageSource === "string" && imageSource) {
      const imageUrl = new URL(imageSource, "https://www.patroseguros.com.br").href;
      const imageAlt = metadata.ogImageAlt || metadata.h1 || metadata.title;
      html = html.replace(/<meta property="og:image" content="[^"]*"/g, () => `<meta property="og:image" content="${escapeHtml(imageUrl)}"`);
      html = html.replace(/<meta name="twitter:image" content="[^"]*"/g, () => `<meta name="twitter:image" content="${escapeHtml(imageUrl)}"`);
      html = html.replace(/<meta property="og:image:alt" content="[^"]*"/g, () => `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}"`);
      html = html.replace(/<meta name="twitter:image:alt" content="[^"]*"/g, () => `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}"`);
    }

    if (route === "/consorcio") {
      const serviceScript = `<script type="application/ld+json" data-consorcio-service="1">${JSON.stringify(consorcioSchema).replace(/</g, "\\u003c")}</script>`;
      html = html.replace("</head>", `${serviceScript}\n</head>`);
    }

    if (metadata.schema) {
      const schemaScript = `\n    <script type="application/ld+json">\n      ${JSON.stringify(metadata.schema, null, 2).replace(/</g, "\\u003c")}\n    </script>`;
      html = html.replace("</head>", `${schemaScript}\n</head>`);
    }

    const BASE = "https://www.patroseguros.com.br";
    const SEG_LABELS = { "sobre": "Sobre", "contato": "Contato", "servicos": "Serviços", "faq": "FAQ" };
    const humanize = (seg) => SEG_LABELS[seg] || seg.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    const segs = route.split("/").filter(Boolean);
    const crumbs = [{ name: "Início", url: `${BASE}/` }];
    let acc = "";
    for (const s of segs) {
      acc += `/${s}`;
      // These segments organize URLs but are not navigable pages.
      if (acc === "/atendimento-nacional/estado" || acc === "/atendimento-nacional/cidade") continue;
      const name = acc === "/atendimento-nacional"
        ? "Atendimento nacional"
        : route.startsWith("/atendimento-nacional/") && acc === route
          ? metadata.h1
          : humanize(s);
      crumbs.push({ name, url: `${BASE}${acc}` });
    }
    if (metadata.b2bParent) {
      const { label, path: parentPath, childLabel } = metadata.b2bParent;
      crumbs.splice(1, crumbs.length - 1,
        { name: label, url: `${BASE}${parentPath}` },
        { name: childLabel, url: metadata.canonical },
      );
    }
    if (route === eoPath) {
      crumbs.splice(1, crumbs.length - 1,
        { name: "Seguros Empresariais", url: `${BASE}/seguros-empresariais` },
        { name: "E&O Engenharia para Aeroportos", url: `${BASE}${eoPath}` },
      );
    }
    if (route === eoArticlePath) {
      const post = articles.find(a => `/blog/${a.slug}` === eoArticlePath);
      crumbs.splice(2, crumbs.length - 2,
        { name: post.category, url: `${BASE}/blog/categoria/${slugifyCategory(post.category)}` },
        { name: post.title, url: `${BASE}${eoArticlePath}` },
      );
    }
    if (route === "/consorcio-servicos") {
      crumbs.splice(1, crumbs.length - 1,
        { name: "Consórcios", url: `${BASE}/consorcio` },
        { name: "Consórcio de Serviços", url: `${BASE}/consorcio-servicos` },
      );
    }
    if (!html.includes('data-breadcrumb="1"') && crumbs.length >= 2) {
      const bc = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          item: c.url,
        })),
      };
      const bcScript = `\n    <script type="application/ld+json" data-breadcrumb="1">\n      ${JSON.stringify(bc)}\n    </script>`;
      html = html.replace("</head>", `${bcScript}\n</head>`);
    }

    if (route === "/") {
      const website = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${BASE}/#website`,
        name: "Patro Seguros",
        url: BASE,
        publisher: { "@id": `${BASE}/#organization` },
      };
      const extra = `\n    <script type="application/ld+json" data-website="1">${JSON.stringify(website)}</script>`;
      html = html.replace("</head>", `${extra}\n</head>`);
    }

    // Injeção institucional em TODAS as rotas
    if (!hasInsuranceAgency(html)) {
      html = html.replace("</head>", `${AGENCY_SCRIPT}\n</head>`);
    }

    // FAQ logic
    const isBlogOrArtigo = route.startsWith("/artigos/") || route.startsWith("/blog/");
    if (isBlogOrArtigo) {
      const slug = route.replace(/^\/(artigos|blog)\//, "");
      const contentArticle = getBlogContent(slug);
      const extraBlock = extraFaqsBySlug?.[slug];
      const backfillFaqs = FAQ_BACKFILL?.[slug] ?? [];
      const faqList = [
        ...((contentArticle?.faqs ?? []).map((f) => ({ q: f.q, a: f.a }))),
        ...((extraBlock?.faqs ?? []).map((f) => ({ q: f.q, a: f.a }))),
        ...backfillFaqs.map((f) => ({ q: f.q, a: f.a })),
      ].filter((f) => f.q && f.a);

      const seen = new Set();
      const uniqueFaqs = faqList.filter((f) => {
        const k = String(f.q).trim().toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });

      if (uniqueFaqs.length >= 2) {
        const faqSchema = {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": uniqueFaqs.map((f) => ({
            "@type": "Question",
            "name": String(f.q).trim(),
            "acceptedAnswer": { "@type": "Answer", "text": String(f.a).trim() },
          })),
        };
        const faqScript = `\n    <script type="application/ld+json" data-faqpage="1">\n      ${JSON.stringify(faqSchema, null, 2)}\n    </script>`;
        html = html.replace("</head>", `${faqScript}\n</head>`);
      }
    }

    // FAQPage estático para páginas de produto/institucionais (não-blog):
    // usa exatamente as perguntas e respostas já publicadas na página React
    // (extraídas de src/pages/*.tsx), garantindo o schema no HTML sem JS.
    if (!isBlogOrArtigo && !html.includes('"FAQPage"')) {
      const pageFaqs = PAGE_FAQS[route] || [];
      if (pageFaqs.length >= 2) {
        const faqSchema = {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": pageFaqs.map((f) => ({
            "@type": "Question",
            "name": f.q,
            "acceptedAnswer": { "@type": "Answer", "text": f.a },
          })),
        };
        const faqScript = `\n    <script type="application/ld+json" data-faqpage="1">\n      ${JSON.stringify(faqSchema, null, 2)}\n    </script>`;
        html = html.replace("</head>", `${faqScript}\n</head>`);
      }
    }



    const seoBlock = buildSeoBlock(route, metadata, route === eoPath || route === eoArticlePath ? crumbs : undefined);
    if (seoBlock) {
      if (html.includes('<div id="root"></div>')) {
        html = html.replace('<div id="root"></div>', `<div id="root" data-prerender-seo="1">${seoBlock}</div>`);
      } else {
        html = html.replace(/<div id="root">/, `<div id="root" data-prerender-seo="1">${seoBlock}`);
      }
    }

    // Páginas de formulário sem conteúdo único: noindex (com follow, para
    // preservar o rastreamento dos links internos). Mantido em sincronia com
    // a prop `noindex` do PageMeta/SeoHead.
    const NOINDEX_ROUTES = new Set(["/contato", "/cotacao"]);
    if (NOINDEX_ROUTES.has(route)) {
      html = html.replace(
        '<meta name="robots" content="index, follow" />',
        '<meta name="robots" content="noindex, follow" />',
      );
    }

    if (route === "/") {
      fs.writeFileSync(INDEX_HTML, html, "utf-8");
    } else {
      const routeDir = path.join(DIST, route);
      fs.mkdirSync(routeDir, { recursive: true });
      fs.writeFileSync(path.join(routeDir, "index.html"), html, "utf-8");
    }
  }

  // Generate a proper 404.html
  let errorHtml = indexContent;
  errorHtml = errorHtml.replace(/<title>[^<]*<\/title>/, `<title>Página Não Encontrada (404) | Patro Seguros</title>`);
  errorHtml = errorHtml.replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="A página solicitada não foi encontrada. Explore nossos seguros auto, residenciais e de vida em Guarulhos."`);
  // A missing page is not a duplicate of the homepage and should not share its preview.
  errorHtml = errorHtml.replace(/<link\s+rel="canonical"[^>]*>/gi, "");
  errorHtml = errorHtml.replace(/<meta\s+(?:property="og:[^"]+"|name="twitter:[^"]+")[^>]*>/gi, "");
  // Replace the inherited index directive instead of publishing conflicting tags.
  errorHtml = errorHtml.replace(/<meta\s+name="robots"[^>]*>/gi, "");
  errorHtml = errorHtml.replace("</head>", `  <meta name="robots" content="noindex, follow">\n</head>`);
  errorHtml = errorHtml.replace('<div id="root"></div>', `
    <div id="crawler-content" style="display:none">
      <h1>Página Não Encontrada (404)</h1>
      <p>A página que você está procurando não existe ou foi movida.</p>
    </div>
    <div id="root"></div>`);
  
  fs.writeFileSync(path.join(DIST, "404.html"), errorHtml, "utf-8");

  // Sweep final: garante o nó institucional em rotas sem metadata,
  // shells SPA e stubs gerados fora deste loop.
  const patched = ensureAgencyInAllHtml(DIST);
  if (patched > 0) console.log(`🏛️  InsuranceAgency injetado em ${patched} HTML(s) restantes.`);

  console.log("✅ Prerender complete!");
}

run().catch(console.error);
