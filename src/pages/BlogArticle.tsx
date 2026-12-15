import { useParams, Link } from "react-router-dom";
import { Fragment, lazy, Suspense, useMemo } from "react";
import Header from "@/components/Header";
import EoAirportArticle from "@/components/EoAirportArticle";
import { eoAeroportoArticle } from "@/lib/blogData";
import ExternalLink from "@/components/ExternalLink";
import Footer from "@/components/Footer";
import PageMeta from "@/components/PageMeta";
import SpeakableSchema from "@/components/SpeakableSchema";
import FAQSchema from "@/components/FAQSchema";
import Breadcrumb from "@/components/Breadcrumb";
import GooglePreferredSource from "@/components/GooglePreferredSource";
import OrganizationSchema from "@/components/OrganizationSchema";
import ArticleSchema from "@/components/ArticleSchema";
import { getCanonicalUrl, CANONICAL_BASE_URL } from "@/lib/canonical";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MessageCircle, ArrowLeft, ArrowRight, Calendar, Clock, User, Check, X, Scale, TrendingDown } from "lucide-react";
import { trackWhatsAppClick, trackCotacaoClick } from "@/lib/tracking";
import { getArticleMeta, getRelatedArticles, formatDate, slugifyCategory } from "@/lib/blogData";
import { getAuthorSlugByName, getAuthorByName } from "@/lib/blogAuthors";
import EbookConsorcioBanner from "@/components/EbookConsorcioBanner";
import ContextualSeoHub from "@/components/ContextualSeoHub";
import { getArticleImage, getArticleImageAlt } from "@/lib/blogImages";
import OptimizedImage from "@/components/OptimizedImage";
import { extraFaqsBySlug } from "@/data/blogExtraData";
import { blogFaqBackfill } from "@/data/blogFaqBackfill";
import { getBlogContent } from "@/data/blogContentIndex";
import { useABTest } from "@/hooks/useABTest";
import ArticleInlineCTA from "@/components/ArticleInlineCTA";
import EditorialNextSteps from "@/components/EditorialNextSteps";
import { getEditorialTopic } from "@/lib/editorialConnections";

const PHONE = "551151997500";
const WHATSAPP_BASE_URL = `https://wa.me/${PHONE}`;
const BlogFormCTA = lazy(() => import("@/components/BlogFormCTA"));
const StickyQuoteBar = lazy(() => import("@/components/StickyQuoteBar"));

const defaultArticle = {
  title: "Artigo não encontrado",
  content: "O conteúdo solicitado não está disponível no momento.",
  faqs: []
};

const BlogArticle = () => {
  const { slug } = useParams();
  const variant = useABTest(`blog_cta_${slug || 'default'}`);

  // Lookup SÍNCRONO no índice unificado de conteúdo (8 módulos mesclados).
  // Essencial para o SSG capturar o conteúdo já renderizado sem race.
  const article = useMemo(() => getBlogContent(slug) ?? defaultArticle, [slug]);
  const meta = slug ? getArticleMeta(slug) : undefined;
  const related = slug ? getRelatedArticles(slug, 3) : [];
  const authorInfo = meta ? getAuthorByName(meta.author) : undefined;
  const extraFaqBlock = slug ? extraFaqsBySlug[slug] : undefined;
  const allFaqs = [
    ...(article?.faqs ?? []).map((f: any) => ({ q: f.q, a: f.a })),
    ...(extraFaqBlock?.faqs ?? []),
    ...((extraFaqBlock?.timeline?.stages ?? []).map((s: any) => ({ q: s.faqQ, a: s.faqA }))),
    ...((extraFaqBlock?.comparison?.rows ?? [])
      .filter((r: any) => r.faqQ && r.faqA)
      .map((r: any) => ({ q: r.faqQ as string, a: r.faqA as string }))),
    // Backfill: garante ≥ 2 Q&A em posts que originalmente têm 1.
    // Só entra se houver entrada para o slug em blogFaqBackfill.
    ...((slug && blogFaqBackfill[slug]) ? blogFaqBackfill[slug] : []),
  ].filter(f => f.q && f.a);


  const isEoArticle = slug === eoAeroportoArticle.slug;
  const articleImageUrl = slug ? new URL(isEoArticle ? "/images/engenharia-aeroportuaria-projetos.jpg" : getArticleImage(slug), CANONICAL_BASE_URL).href : undefined;

  const isTractorPricingArticle = slug === "quanto-custa-seguro-trator-agricola-2026";
  const isConsorcioAgroArticle = slug === "consorcio-maquinas-agricolas-vale-a-pena-finame-credito-rural";
  const isConsorcioCaminhoesArticle = slug === "consorcio-de-caminhoes-como-renovar-frota-sem-juros";
  const isConsorcioLinhaAmarelaArticle = slug === "consorcio-linha-amarela-escavadeiras-retroescavadeiras";
  const isConsorcioPesadosArticle = isConsorcioAgroArticle || isConsorcioCaminhoesArticle || isConsorcioLinhaAmarelaArticle;
  const isCartaContempladaArticle = slug === "carta-de-credito-contemplada-riscos-como-fugir-de-golpes";
  const isConsorcioEletricosArticle = slug === "consorcio-carro-eletrico-ou-hibrido-vale-a-pena-financiamento";
  const isConsorcioEnergiaSolarArticle = slug === "consorcio-de-energia-solar-instalar-placas-sem-juros";
  const isConsorcioQuitacaoImobiliariaArticle = slug === "usar-consorcio-para-quitar-financiamento-imobiliario-interveniencia-quitante";
  const isConsorcioTaxaArticle = slug === "taxa-de-administracao-no-consorcio-como-calcular-custo-real";
  const isConsorcioArticle = isConsorcioPesadosArticle || isCartaContempladaArticle || isConsorcioEletricosArticle || isConsorcioEnergiaSolarArticle || isConsorcioQuitacaoImobiliariaArticle || isConsorcioTaxaArticle;
  const insuranceType = isConsorcioTaxaArticle ? "Consórcio Planejado" : isConsorcioQuitacaoImobiliariaArticle ? "Consórcio para quitação de financiamento imobiliário" : isConsorcioLinhaAmarelaArticle ? "Consórcio linha amarela" : isConsorcioEnergiaSolarArticle ? "Consórcio de energia solar" : isConsorcioEletricosArticle ? "Consórcio de carros elétricos e híbridos" : isConsorcioCaminhoesArticle ? "Consórcio de caminhões" : isConsorcioAgroArticle ? "Consórcio de máquinas agrícolas" : isTractorPricingArticle ? "Seguro de trator agrícola" : meta?.category || "Seguro";
  const whatsappMessage = `Olá, vim pelo artigo "${article.title}" no blog da Patro Seguros e gostaria de mais informações sobre ${insuranceType.toLowerCase()}.`;
  const whatsappUrl = `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(whatsappMessage)}`;
  const quoteHref = isConsorcioTaxaArticle
    ? "/consorcio#comparar"
    : isConsorcioQuitacaoImobiliariaArticle
    ? "/consorcio-imoveis"
    : isConsorcioEnergiaSolarArticle
    ? "/consorcio-servicos"
    : isConsorcioEletricosArticle
    ? "/consorcio#comparar"
    : isCartaContempladaArticle
    ? "/consorcio#comparar"
    : isConsorcioPesadosArticle
      ? "/consorcio-pesados-maquinas"
      : slug === "investir-em-imoveis-com-consorcio-aluguel-paga-parcela"
        ? "/consorcio-imoveis"
        : isTractorPricingArticle
          ? "/seguro-trator-agricola#solicitar-cotacao"
          : `/cotacao?tipo=${meta?.category.toLowerCase().replace(/\s+/g, "-") || "geral"}`;
  const comparisonCaption = isConsorcioTaxaArticle
    ? "Taxa de administração e juros: comparação didática sem reajustes ou outros custos"
    : isConsorcioQuitacaoImobiliariaArticle
    ? "Quitar financiamento com consórcio: exemplo didático e custos a comparar"
    : isConsorcioLinhaAmarelaArticle
    ? "Consórcio linha amarela, CDC e Finame: critérios para comparar propostas"
    : isConsorcioEnergiaSolarArticle
    ? "Consórcio de energia solar e CDC solar: exemplo didático de custos"
    : isConsorcioEletricosArticle
    ? "Consórcio de carro elétrico ou híbrido e financiamento CDC: exemplo didático de custos"
    : isCartaContempladaArticle
    ? "Carta contemplada de terceiros e grupo com planejamento de lance: custos e riscos"
    : isConsorcioCaminhoesArticle
      ? "Consórcio de caminhões e CDC: critérios para comparar propostas"
      : "Consórcio, Finame e CDC: critérios para comparar propostas";

  return (
    <>
      <PageMeta
        title={meta?.seoTitle || `${meta?.title || article.title} | Patro Seguros`}
        absoluteTitle
        description={meta?.excerpt || `${article.title} — Leia o artigo completo no blog da Patro Seguros. Dicas e informações sobre seguros em Guarulhos.`}
        noindex={article === defaultArticle}
        ogType={article === defaultArticle ? "website" : "article"}
        ogImage={articleImageUrl}
        ogImageAlt={slug ? getArticleImageAlt(slug, article.title) : undefined}
      />
      <SpeakableSchema
        url={slug ? `https://www.patroseguros.com.br/blog/${slug}` : undefined}
        selectors={["h1", "article h2", "article h3", '[data-speakable="answer"]', '[data-speakable="faq"] h3']}
      />
      {allFaqs.length > 0 && (
        <FAQSchema faqs={allFaqs.map(f => ({ question: f.q, answer: f.a }))} />
      )}

      {meta && slug && (() => {
        // Canonical URL uses the www. host to match the <link rel="canonical">
        // emitted by PageMeta, keeping JSON-LD `url`/`@id` consistent across signals.
        const articleUrl = getCanonicalUrl(`/blog/${slug}`);
        const imageUrl = articleImageUrl!;
        const howToSchema = extraFaqBlock?.timeline ? {
          "@context": "https://schema.org",
          "@type": "HowTo",
          "name": extraFaqBlock.timeline.title,
          "description": extraFaqBlock.timeline.subtitle ?? extraFaqBlock.timeline.title,
          "inLanguage": "pt-BR",
          "totalTime": "P30D",
          "image": [imageUrl],
          "supply": [
            { "@type": "HowToSupply", "name": "Boletim de Ocorrência (BO)" },
            { "@type": "HowToSupply", "name": "CNH do condutor" },
            { "@type": "HowToSupply", "name": "CRLV do veículo" },
            { "@type": "HowToSupply", "name": "CT-e e nota fiscal da carga" },
            { "@type": "HowToSupply", "name": "Relatório do rastreador" },
            { "@type": "HowToSupply", "name": "Laudo da gerenciadora de risco" },
          ],
          "tool": [
            { "@type": "HowToTool", "name": "Central 24h da seguradora" },
            { "@type": "HowToTool", "name": "Corretor de seguros (Patro Seguros)" },
          ],
          "step": extraFaqBlock.timeline.stages.map((s, i) => ({
            "@type": "HowToStep",
            "position": i + 1,
            "name": s.label,
            "text": `${s.eta}. ${s.bullets.join(". ")}.`,
            "url": `${articleUrl}#etapa-${i + 1}`,
            "itemListElement": s.bullets.map((b, j) => ({
              "@type": "HowToDirection",
              "position": j + 1,
              "text": b,
            })),
          })),
        } : null;
        return (
          <>
            <ArticleSchema
              url={articleUrl}
              headline={meta.title}
              description={meta.excerpt}
              image={imageUrl}
              datePublished={meta.date}
              dateModified={meta.updatedAt || meta.date}
              authorName={meta.author}
              authorUrl={`${CANONICAL_BASE_URL}/blog/autor/${getAuthorSlugByName(meta.author)}`}
              authorImage={authorInfo ? new URL(authorInfo.image, `${CANONICAL_BASE_URL}/`).href : undefined}
              authorSusep={authorInfo?.susep}
              authorKnowsAbout={authorInfo?.expertise}
              category={meta.category}
              tags={meta.tags}
              wordCount={article.content.split(/\s+/).length}
              readTimeMinutes={meta.readTime}
            />
            {howToSchema && (
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
              />
            )}
            <OrganizationSchema />
          </>
        );
      })()}
      <Header />
      <main id="main-content" className="outline-none">
        {meta && (
          <Breadcrumb
            items={[
              { label: "Blog", href: "/blog" },
              { label: meta.category, href: `/blog/categoria/${slugifyCategory(meta.category)}` },
              { label: article.title },
            ]}
          />
        )}
        {isEoArticle ? <EoAirportArticle /> : <><section className="gradient-hero py-16 relative overflow-hidden">
          {slug && (
            <OptimizedImage
              src={getArticleImage(slug)}
              alt=""
              className="absolute inset-0 w-full h-full"
              eager
              placeholderClass="bg-transparent"
              style={{ opacity: 0.2 }}
            />
          )}
          <div className="container mx-auto px-4 max-w-3xl relative z-10">
            <Link to="/blog" className="inline-flex items-center text-sm text-white/60 hover:text-white mb-6">
              <ArrowLeft className="mr-1 h-4 w-4" /> Voltar ao Blog
            </Link>
            <h1 className="text-white mb-4">{meta?.title || article.title}</h1>
            {meta && (() => {
              const topic = `${meta.category} ${meta.slug}`.toLowerCase();
              const [href, label] = /cons[oó]rcio|consorcio/.test(topic)
                ? ["/consorcio", "consórcio: modalidades e planejamento"]
                : /sa[uú]de/.test(topic)
                ? ["/plano-de-saude-guarulhos", "planos de saúde: opções e critérios de contratação"]
                : /agro|rural|trator/.test(topic)
                ? ["/seguro-agro", "seguros para o agronegócio"]
                : /flat|residencial|im[oó]ve/.test(topic)
                ? ["/seguro-residencial", "seguro residencial: coberturas e contratação"]
                : /auto|moto|ve[ií]cul|fipe|cnh|tr[aâ]nsito/.test(topic)
                ? ["/seguro-auto", "seguro auto: coberturas e cotação"]
                : /vida/.test(topic)
                ? ["/seguro-vida", "seguro de vida: proteção e contratação"]
                : /empres|comercia|consult[oó]rio|cl[ií]nica|escrit[oó]rio|cyber/.test(topic)
                ? ["/seguro-empresarial", "seguro empresarial: proteção para sua atividade"]
                : ["/servicos", "serviços de seguros e orientação da Patro"];
              return <p className="mb-4 text-sm text-white/80">Para aplicar as orientações deste artigo, conheça <Link to={href} className="underline underline-offset-4 hover:text-white">{label}</Link>.</p>;
            })()}
            {meta && (
              <div className="flex flex-wrap items-center gap-4 text-sm text-white/60">
                <Link
                  to={`/blog/autor/${getAuthorSlugByName(meta.author)}`}
                  className="flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <User className="h-3.5 w-3.5" />{meta.author}
                </Link>
                {meta.date && (
                  <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /><time dateTime={meta.date}>{formatDate(meta.date)}</time></span>
                )}
                <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{meta.readTime} min de leitura</span>
                <span className="bg-white/10 px-2 py-0.5 rounded text-xs">{meta.category}</span>
                {meta.updatedAt && meta.updatedAt !== meta.date && (
                  <span className="flex items-center gap-1.5 bg-[#F2994A]/20 text-white px-2 py-0.5 rounded text-xs font-medium">
                    Atualizado em {formatDate(meta.updatedAt)}
                  </span>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="py-12">
          <div className="container mx-auto px-4 max-w-3xl">
            {/* CTA persistente — TOPO do post */}
            <div className="mb-10 p-5 md:p-6 rounded-xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-center gap-4">
              <div className="flex-1 text-center sm:text-left">
                <p className="text-sm font-semibold text-primary mb-1">{isConsorcioLinhaAmarelaArticle ? "Planeje a próxima máquina da sua obra ou locadora" : isConsorcioEnergiaSolarArticle ? "Planeje seu projeto de energia solar" : isConsorcioEletricosArticle ? "Planeje a troca para um carro elétrico ou híbrido" : isCartaContempladaArticle ? "Compare alternativas antes de comprometer suas economias" : isConsorcioCaminhoesArticle ? "Planeje a renovação da sua frota" : isConsorcioAgroArticle ? "Planeje a próxima máquina da sua fazenda" : isTractorPricingArticle ? "Cotação de trator com atendimento nacional" : "Cotação rápida em Guarulhos"}</p>
                <p className="text-xs text-muted-foreground text-balance">{isConsorcioArticle ? "Compare custos, crédito líquido e regras de contemplação. Atendimento nacional, sem promessa de prazo." : isTractorPricingArticle ? "Informe sua máquina e a operação para comparar as condições disponíveis." : <>Compare {insuranceType} em 16 seguradoras. Retorno em até 2h úteis.</>}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto shrink-0">
                <ExternalLink href={whatsappUrl} onClick={() => trackWhatsAppClick("blog-article-top")}
                  aria-label={`Falar no WhatsApp sobre ${insuranceType} — abre em nova aba`}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#25D366] text-white text-xs font-bold hover:bg-[#1ebe57] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </ExternalLink>
                <Link
                  to={quoteHref}
                  onClick={() => trackCotacaoClick("blog-article-top")}
                  aria-label={isConsorcioArticle ? `Simular ${insuranceType} — abrir página de simulação` : `Pedir cotação de ${insuranceType} — abrir formulário`}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[hsl(var(--cta))] text-[hsl(var(--cta-foreground))] text-xs font-bold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  {isConsorcioArticle ? "Simular Consórcio" : "Pedir Cotação"} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>


            <div className="prose prose-lg max-w-none">
              {(() => {
                const paragraphs = article.content.split("\n\n");
                // Midpoint injection: escolhe um ponto ~50% dos parágrafos,
                // avançando até o próximo início de parágrafo "normal" (não
                // marcador especial). Se o artigo for muito curto (<6), pula.
                let midIdx = -1;
                if (paragraphs.length >= 6) {
                  const target = Math.floor(paragraphs.length / 2);
                  for (let k = target; k < paragraphs.length; k++) {
                    const t = paragraphs[k].trim();
                    if (!t.startsWith("[[CTA_") && !t.startsWith("#") && t.length > 40) {
                      midIdx = k;
                      break;
                    }
                  }
                }
                return paragraphs.map((p, i) => {
                  const node = (() => {
                // Inline CTA block para o post Agrishow 2026
                if (p.trim() === "[[CTA_AGRISHOW]]") {
                  return (
                    <div
                      key={i}
                      className="my-10 p-6 md:p-8 rounded-xl bg-primary text-primary-foreground shadow-elegant"
                    >
                      <div className="text-center">
                        <span className="inline-block bg-[hsl(var(--cta))]/20 text-[hsl(var(--cta))] text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                          Semana Agrishow 2026
                        </span>
                        <h3 className="text-xl md:text-2xl font-bold mb-2">
                          Aproveite as condições especiais em seguro de máquinas agrícolas
                        </h3>
                        <p className="text-primary-foreground/80 text-sm md:text-base mb-6 max-w-xl mx-auto">
                          Cotação prioritária em até 2 horas úteis, comparação entre 6 seguradoras e atendimento em todo o Brasil.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                          <Link to="/cotacao" onClick={() => trackCotacaoClick("blog-agrishow-inline")}>
                          {/* accessible name inherited from button text */}
                            <Button size="lg" variant="cta" className="w-full sm:w-auto font-semibold">
                              Pedir Cotação Agora <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                          </Link>
                          <ExternalLink href={whatsappUrl} onClick={() => trackWhatsAppClick("blog-agrishow-inline")}
                            aria-label="Falar no WhatsApp sobre seguro de máquinas agrícolas — abre em nova aba"
                          >
                            <Button size="lg" variant="outline" className="w-full sm:w-auto bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground hover:text-primary font-semibold">
                              <MessageCircle className="mr-2 h-4 w-4" /> Falar no WhatsApp
                            </Button>
                          </ExternalLink>
                        </div>
                      </div>
                    </div>
                  );
                }
                // Inline CTA block para Seguro de Frota
                if (p.trim() === "[[CTA_FROTA]]") {
                  return (
                    <div
                      key={i}
                      className="my-10 p-6 md:p-8 rounded-xl bg-primary text-primary-foreground shadow-elegant"
                    >
                      <div className="text-center">
                        <span className="inline-block bg-[hsl(var(--cta))]/20 text-[hsl(var(--cta))] text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                          Soluções para Transportadoras
                        </span>
                        <h3 className="text-xl md:text-2xl font-bold mb-2">
                          Proteja sua frota com quem entende de logística em Guarulhos
                        </h3>
                        <p className="text-primary-foreground/80 text-sm md:text-base mb-6 max-w-xl mx-auto">
                          Reduza custos de sinistralidade e garanta a operação 24h. Cotação personalizada para frotas a partir de 3 veículos.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                          <Link to="/cotacao?tipo=frota" onClick={() => trackCotacaoClick("blog-frota-inline")}>
                            <Button size="lg" variant="cta" className="w-full sm:w-auto font-semibold">
                              Pedir Cotação Agora <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                          </Link>
                          <ExternalLink href={whatsappUrl} onClick={() => trackWhatsAppClick("blog-frota-inline")}
                            aria-label="Falar no WhatsApp sobre seguro de frota — abre em nova aba"
                          >
                            <Button size="lg" variant="outline" className="w-full sm:w-auto bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground hover:text-primary font-semibold">
                              <MessageCircle className="mr-2 h-4 w-4" /> Falar no WhatsApp
                            </Button>
                          </ExternalLink>
                        </div>
                      </div>
                    </div>
                  );
                }
                // Renderiza títulos, listas, destaques e links como HTML semântico.
                // O conteúdo continua sendo texto React, nunca HTML arbitrário.
                const renderInline = (text: string) => text
                  .split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g)
                  .map((part, j) => {
                    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
                    if (linkMatch) {
                      const [, label, url] = linkMatch;
                      if (url.startsWith("/") && !url.startsWith("//")) {
                        return <Link key={j} to={url} className="text-primary underline hover:text-primary/80 font-medium">{label}</Link>;
                      }
                      if (/^https?:\/\//i.test(url)) {
                        return <a key={j} href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline hover:text-primary/80 font-medium">{label}</a>;
                      }
                      return <Fragment key={j}>{label}</Fragment>;
                    }
                    if (part.startsWith("**") && part.endsWith("**")) {
                      return <strong key={j}>{part.slice(2, -2)}</strong>;
                    }
                    return <Fragment key={j}>{part}</Fragment>;
                  });
                const heading = p.trim().match(/^(#{2,3})\s+([^\n]+)$/);
                if (heading) {
                  return heading[1].length === 2
                    ? <h2 key={i} className="mt-10 mb-4">{renderInline(heading[2])}</h2>
                    : <h3 key={i} className="mt-6 mb-3">{renderInline(heading[2])}</h3>;
                }
                const lines = p.trim().split("\n");
                if (isConsorcioArticle && lines.length > 2 && lines.every(line => line.startsWith("|"))) {
                  const cells = (line: string) => line.split("|").slice(1, -1).map(cell => cell.trim());
                  return (
                    <div key={i} className="my-8 overflow-x-auto rounded-lg border border-border" role="region" aria-label={comparisonCaption} tabIndex={0}>
                      <table className="w-full min-w-[680px] text-sm text-left">
                        <caption className="p-4 text-left font-semibold">{comparisonCaption}</caption>
                        <thead className="bg-muted"><tr>{cells(lines[0]).map((cell, j) => <th key={j} scope="col" className="p-3 align-top">{renderInline(cell)}</th>)}</tr></thead>
                        <tbody>{lines.slice(2).map((line, row) => <tr key={row} className="border-t border-border">{cells(line).map((cell, col) => col === 0 ? <th key={col} scope="row" className="p-3 align-top font-semibold">{renderInline(cell)}</th> : <td key={col} className="p-3 align-top text-muted-foreground">{renderInline(cell)}</td>)}</tr>)}</tbody>
                      </table>
                    </div>
                  );
                }
                if (lines.every(line => line.startsWith("- "))) {
                  return <ul key={i} className="list-disc pl-6 mb-6 space-y-2 text-muted-foreground">{lines.map((line, j) => <li key={j}>{renderInline(line.slice(2))}</li>)}</ul>;
                }
                if ((isConsorcioQuitacaoImobiliariaArticle || isConsorcioTaxaArticle) && lines.every(line => /^\d+\.\s/.test(line))) {
                  return <ol key={i} className="list-decimal pl-6 mb-6 space-y-2 text-muted-foreground">{lines.map((line, j) => <li key={j}>{renderInline(line.replace(/^\d+\.\s+/, ""))}</li>)}</ol>;
                }
                return <p key={i} className="text-muted-foreground mb-4 whitespace-pre-line">{renderInline(p)}</p>;
                  })();
                  if (i === midIdx) {
                    return (
                      <Fragment key={`mid-${i}`}>
                        {node}
                        <ArticleInlineCTA
                          quoteHref={quoteHref}
                          whatsappUrl={whatsappUrl}
                          source={`blog-article-mid-${slug || "unknown"}`}
                          headline={isConsorcioTaxaArticle ? "Compare o custo total do seu consórcio" : isConsorcioQuitacaoImobiliariaArticle ? "Compare a quitação do seu financiamento com consórcio" : isConsorcioLinhaAmarelaArticle ? "Compare planos para escavadeiras e retroescavadeiras" : isConsorcioEnergiaSolarArticle ? "Compare planos para seu projeto de energia solar" : isConsorcioEletricosArticle ? "Compare consórcio e financiamento para seu próximo carro" : isCartaContempladaArticle ? "Planeje sua compra com informação e cautela" : isConsorcioCaminhoesArticle ? "Planeje seu consórcio de caminhões e implementos" : isConsorcioAgroArticle ? "Planeje seu consórcio de máquinas agrícolas" : isTractorPricingArticle ? "Compare as condições para o seu trator" : undefined}
                          subline={isConsorcioQuitacaoImobiliariaArticle ? "Avalie saldo devedor, crédito líquido e todos os custos. Sem garantia de economia ou contemplação." : isConsorcioArticle ? "Compare custos, regras de lance e crédito líquido disponível para comprar. Sem garantia de contemplação." : isTractorPricingArticle ? "Confira coberturas, franquias, implementos e transporte conforme a sua operação. Atendimento comercial nacional." : undefined}
                          variant="soft"
                        />
                      </Fragment>
                    );
                  }
                  return node;
                });
              })()}

              {/* Novo bloco de CTA no meio do conteúdo (dinâmico) */}
              {!isConsorcioArticle && <div className="my-12 p-8 rounded-2xl bg-slate-900 text-white shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-primary/30 transition-colors" />
                <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
                  <div className="flex-1 text-center md:text-left text-balance">
                    <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-primary text-[10px] font-bold uppercase tracking-widest mb-4">{isTractorPricingArticle ? "Atendimento nacional ao produtor" : "Oportunidade em Guarulhos"}</span>
                    <h3 className="text-2xl md:text-3xl font-bold mb-4 text-white">{isTractorPricingArticle ? "Quanto custa proteger o seu trator?" : "Precisa proteger seu patrimônio hoje?"}</h3>
                    <p className="text-slate-400 text-sm md:text-base leading-relaxed">
                      {isTractorPricingArticle
                        ? "Envie marca, modelo, ano e uso da máquina. A Patro analisa as condições disponíveis, incluindo implementos e exigências do financiamento."
                        : <>Nossa equipe na <strong className="text-white">Patro Seguros (Cidade Maia)</strong> compara 16+ seguradoras para você em tempo recorde. Receba seu orçamento em até 2 horas.</>}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 w-full md:w-auto shrink-0">
                    <Link to={quoteHref} onClick={() => trackCotacaoClick("blog-middle-cta")}>
                      <Button size="lg" className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-14 px-8 rounded-xl shadow-lg shadow-primary/20 transition-all hover:scale-105">
                        Pedir Cotação Agora <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                    </Link>
                    <ExternalLink href={whatsappUrl} onClick={() => trackWhatsAppClick("blog-middle-cta")}
                      aria-label={`Falar no WhatsApp sobre ${insuranceType} — abre em nova aba`}
                    >
                      <Button variant="outline" size="lg" className="w-full h-14 px-8 rounded-xl border-white/10 bg-white/5 text-white hover:bg-white/10 font-bold transition-all">
                        <MessageCircle className="mr-2 h-5 w-5 text-green-500" /> Falar no WhatsApp
                      </Button>
                    </ExternalLink>
                  </div>
                </div>
              </div>}

            </div>

            {meta?.category === "Consórcio" && (
              <div className="mt-10">
                <EbookConsorcioBanner variant="compact" />
              </div>
            )}

            {extraFaqBlock && (
              <div className="mt-12 border-t pt-8">
                <div className="mb-8 p-6 rounded-xl bg-primary/5 border border-primary/20 text-center">
                  <p className="font-bold text-primary mb-1">
                    {variant === 'A' ? 'Dúvidas sobre o Seguro de Frota?' : 'Quanto sua empresa economizaria com seguro de frota?'}
                  </p>
                  <p className="text-sm text-muted-foreground mb-4">
                    {variant === 'A' 
                      ? 'Fale agora com um especialista em logística e reduza seus custos.' 
                      : 'Descubra agora as taxas exclusivas para frotas comerciais em Guarulhos.'}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link to={quoteHref} onClick={() => trackCotacaoClick(`blog-faq-before-quote-v${variant}`)}>
                      <Button variant="cta" size="sm" className="w-full sm:w-auto font-bold">
                        {variant === 'A' ? 'Simular Cotação Agora' : 'Garantir Desconto de Frota'}
                      </Button>
                    </Link>
                    <ExternalLink href={whatsappUrl} onClick={() => trackWhatsAppClick(`blog-faq-before-whatsapp-v${variant}`)}>
                    {/* button text supplies name */}
                      <Button variant="outline" size="sm" className="w-full sm:w-auto font-bold border-primary text-primary hover:bg-primary hover:text-white transition-all">
                        <MessageCircle className="mr-2 h-4 w-4" /> {variant === 'A' ? 'Consultoria via WhatsApp' : 'Falar com Especialista de Frota'}
                      </Button>
                    </ExternalLink>
                  </div>
                </div>

                <h2 className="mb-2">{extraFaqBlock.title}</h2>
                {extraFaqBlock.subtitle && (
                  <p className="text-muted-foreground mb-6">{extraFaqBlock.subtitle}</p>
                )}
                <div className="space-y-5">
                  {extraFaqBlock.faqs.map((faq, i) => (
                    <details
                      key={i}
                      className="group rounded-lg border border-border bg-card p-4 open:shadow-sm"
                    >
                      <summary className="cursor-pointer list-none flex items-start justify-between gap-4">
                        <h3 className="text-base md:text-lg font-semibold text-foreground">
                          {faq.q}
                        </h3>
                        <span className="text-primary text-xl leading-none transition-transform group-open:rotate-45 shrink-0">
                          +
                        </span>
                      </summary>
                      <p className="text-muted-foreground mt-3 text-sm md:text-base">
                        {faq.a}
                      </p>
                    </details>
                  ))}
                </div>

                <div className="mt-8 p-6 rounded-xl bg-primary text-primary-foreground text-center shadow-elegant">
                  <h4 className="text-xl font-bold mb-2">
                    {variant === 'A' ? 'Pronto para proteger sua operação?' : 'Sua frota merece a melhor proteção de Guarulhos'}
                  </h4>
                  <p className="text-primary-foreground/80 text-sm mb-5">
                    {variant === 'A' 
                      ? 'Não deixe sua frota vulnerável. Garanta a melhor cobertura com o menor custo de Guarulhos.' 
                      : 'Compare 16 seguradoras em minutos e economize até 30% no seu seguro de frota empresarial.'}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link to={quoteHref} onClick={() => trackCotacaoClick(`blog-faq-after-quote-v${variant}`)}>
                      <Button variant="cta" size="lg" className="w-full sm:w-auto font-bold shadow-lg hover:scale-105 transition-transform">
                        {variant === 'A' ? 'Iniciar Cotação Gratuita' : 'Ver Preços de Frota'} <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                    <ExternalLink href={whatsappUrl} onClick={() => trackWhatsAppClick(`blog-faq-after-whatsapp-v${variant}`)}>
                      <Button variant="outline" size="lg" className="w-full sm:w-auto bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground hover:text-primary font-bold transition-all">
                        <MessageCircle className="mr-2 h-4 w-4" /> {variant === 'A' ? 'Falar com Especialista' : 'Orçamento via WhatsApp'}
                      </Button>
                    </ExternalLink>
                  </div>
                </div>
                {extraFaqBlock.relatedLink && (
                  <div className="mt-6 rounded-lg border-l-4 border-primary bg-primary/5 p-5">
                    <p className="text-sm font-semibold text-primary uppercase tracking-wider mb-1">
                      {extraFaqBlock.relatedLink.label}
                    </p>
                    <h3 className="text-lg font-bold text-foreground mb-2">
                      <Link
                        to={extraFaqBlock.relatedLink.to}
                        className="hover:underline"
                        onClick={() => trackCotacaoClick("blog-frota-faq-internal-link")}
                      >
                        {extraFaqBlock.relatedLink.anchor} →
                      </Link>
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {extraFaqBlock.relatedLink.description}
                    </p>
                    {extraFaqBlock.relatedLink.variations && extraFaqBlock.relatedLink.variations.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-primary/20">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                          Veja também (páginas relacionadas)
                        </p>
                        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                          {extraFaqBlock.relatedLink.variations.map((v, i) => (
                            <li key={i}>
                              <Link
                                to={v.to}
                                onClick={() => trackCotacaoClick(v.trackingLabel)}
                                className="text-primary hover:text-primary/80 underline underline-offset-2"
                              >
                                {v.anchor}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {extraFaqBlock?.timeline && (
              <div className="mt-12 border-t pt-8">
                <h2 className="mb-2">{extraFaqBlock.timeline.title}</h2>
                {extraFaqBlock.timeline.subtitle && (
                  <p className="text-muted-foreground mb-6">
                    {extraFaqBlock.timeline.subtitle}
                  </p>
                )}
                <ol className="relative border-l-2 border-primary/30 pl-6 space-y-6">
                  {extraFaqBlock.timeline.stages.map((stage, i) => (
                    <li key={i} id={`etapa-${i + 1}`} className="relative scroll-mt-24">
                      <span className="absolute -left-[34px] top-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                        <Clock className="h-3.5 w-3.5" />
                      </span>
                      <div className="rounded-lg border border-border bg-card p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <h3 className="text-base md:text-lg font-semibold text-foreground">
                            {stage.label}
                          </h3>
                          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                            <Clock className="h-3 w-3" /> {stage.eta}
                          </span>
                        </div>
                        <ul className="space-y-1.5 text-sm md:text-base text-muted-foreground">
                          {stage.bullets.map((b, j) => (
                            <li key={j} className="flex gap-2">
                              <span className="text-primary mt-1 shrink-0">•</span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="text-xs text-muted-foreground mt-4 italic">
                  Prazos baseados em normas SUSEP e prática de mercado. Podem variar conforme seguradora, complexidade do sinistro e completude da documentação.
                </p>
              </div>
            )}

            {extraFaqBlock?.comparison && (
              <div className="mt-12 border-t pt-8">
                <div className="flex items-center gap-3 mb-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Scale className="h-5 w-5" />
                  </span>
                  <h2 className="m-0">{extraFaqBlock.comparison.title}</h2>
                </div>
                {extraFaqBlock.comparison.subtitle && (
                  <p className="text-muted-foreground mb-6">
                    {extraFaqBlock.comparison.subtitle}
                  </p>
                )}

                {/* Tabela comparativa — desktop */}
                <div className="hidden md:block overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/60">
                        <th className="text-left font-semibold p-4 w-1/4 text-foreground">Critério</th>
                        <th className="text-left font-semibold p-4 w-3/8">
                          <span className="inline-flex items-center gap-2 text-destructive">
                            <X className="h-4 w-4" /> {extraFaqBlock.comparison.columns.without}
                          </span>
                        </th>
                        <th className="text-left font-semibold p-4 w-3/8">
                          <span className="inline-flex items-center gap-2 text-primary">
                            <Check className="h-4 w-4" /> {extraFaqBlock.comparison.columns.with}
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {extraFaqBlock.comparison.rows.map((row, i) => (
                        <tr key={i} className="border-t border-border align-top">
                          <td className="p-4 font-medium text-foreground">{row.criterion}</td>
                          <td className="p-4 text-muted-foreground">{row.without}</td>
                          <td className="p-4 text-foreground">{row.with}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Cards comparativos — mobile */}
                <div className="md:hidden space-y-4">
                  {extraFaqBlock.comparison.rows.map((row, i) => (
                    <div key={i} className="rounded-lg border border-border bg-card p-4">
                      <h3 className="text-base font-semibold text-foreground mb-3">{row.criterion}</h3>
                      <div className="space-y-3">
                        <div className="rounded-md bg-destructive/5 border border-destructive/15 p-3">
                          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-destructive mb-1.5">
                            <X className="h-3.5 w-3.5" /> {extraFaqBlock.comparison!.columns.without}
                          </div>
                          <p className="text-sm text-muted-foreground">{row.without}</p>
                        </div>
                        <div className="rounded-md bg-primary/5 border border-primary/15 p-3">
                          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary mb-1.5">
                            <Check className="h-3.5 w-3.5" /> {extraFaqBlock.comparison!.columns.with}
                          </div>
                          <p className="text-sm text-foreground">{row.with}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Exemplos práticos */}
                {extraFaqBlock.comparison.examples && extraFaqBlock.comparison.examples.length > 0 && (
                  <div className="mt-10">
                    <h3 className="text-xl md:text-2xl font-semibold mb-2 flex items-center gap-2">
                      <TrendingDown className="h-5 w-5 text-primary" />
                      Exemplos práticos: quanto a família economiza
                    </h3>
                    <p className="text-sm text-muted-foreground mb-5">
                      Cenários reais de famílias atendidas pela Patro Seguros (valores e nomes alterados para preservar privacidade).
                    </p>
                    <div className="grid gap-4 md:grid-cols-3">
                      {extraFaqBlock.comparison.examples.map((ex, i) => (
                        <div key={i} className="rounded-xl border border-border bg-card p-5 flex flex-col">
                          <h4 className="text-base font-semibold text-foreground mb-2">{ex.title}</h4>
                          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1 mt-2">Patrimônio</p>
                          <p className="text-sm mb-3">{ex.patrimony}</p>
                          <p className="text-xs uppercase tracking-wider text-destructive flex items-center gap-1.5 mb-1 mt-2">
                            <X className="h-3.5 w-3.5" /> Sem seguro
                          </p>
                          <p className="text-sm text-muted-foreground mb-3">{ex.withoutInsurance}</p>
                          <p className="text-xs uppercase tracking-wider text-primary flex items-center gap-1.5 mb-1 mt-2">
                            <Check className="h-3.5 w-3.5" /> Com seguro
                          </p>
                          <p className="text-sm mb-4">{ex.withInsurance}</p>
                          <div className="mt-auto pt-3 border-t border-border">
                            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Resultado</p>
                            <p className="text-sm font-semibold text-primary">{ex.saved}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {extraFaqBlock.comparison.footnote && (
                  <p className="text-xs text-muted-foreground mt-5 italic">
                    {extraFaqBlock.comparison.footnote}
                  </p>
                )}
              </div>
            )}

            {slug === "seguro-vida-sucessao-patrimonial-itcmd" && (
              <div className="mt-10 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-background to-accent/10 p-6 md:p-8 shadow-sm">
                <div className="flex items-start gap-3 mb-3">
                  <Scale className="h-6 w-6 text-primary shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <h3 className="text-xl md:text-2xl font-bold text-primary mb-2">
                      Simule agora seu seguro de vida para sucessão patrimonial
                    </h3>
                    <p className="text-foreground/85 leading-relaxed">
                      Receba em até <strong>2 horas úteis</strong> uma análise patrimonial gratuita: quanto sua família precisa
                      em capital segurado para cobrir <strong>ITCMD, honorários, custas</strong> e manter o padrão de vida durante
                      o inventário. Comparamos as <strong>16+ seguradoras</strong> parceiras e enviamos as 3 melhores propostas.
                    </p>
                  </div>
                </div>

                <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-foreground/80 mb-6 mt-4">
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 text-primary mt-0.5 shrink-0" /> Cálculo personalizado por estado (alíquota ITCMD)</li>
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 text-primary mt-0.5 shrink-0" /> Estruturação de beneficiários (sem inventário)</li>
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 text-primary mt-0.5 shrink-0" /> Buy-Sell Agreement para sócios de empresas</li>
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 text-primary mt-0.5 shrink-0" /> Atendimento humano com corretor dedicado</li>
                </ul>

                <div className="flex flex-col sm:flex-row gap-3">
                  <ExternalLink href="https://wa.me/551151997500?text=Ol%C3%A1%21%20Li%20o%20artigo%20sobre%20seguro%20de%20vida%20para%20sucess%C3%A3o%20patrimonial%20e%20gostaria%20de%20uma%20simula%C3%A7%C3%A3o%20personalizada%20para%20cobrir%20ITCMD%20e%20invent%C3%A1rio." onClick={() => trackWhatsAppClick("blog_cta_sucessao_patrimonial")}
                    className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1fb955] text-white px-5 py-3 rounded-md font-semibold transition shadow-sm"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    Pedir simulação no WhatsApp
                  </ExternalLink>
                  <Link
                    to="/seguro-vida/formulario"
                    onClick={() => trackCotacaoClick("blog_cta_sucessao_patrimonial")}
                    className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-accent-foreground px-5 py-3 rounded-md font-semibold transition shadow-sm"
                  >
                    Solicitar cotação online
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </div>

                <p className="text-xs text-muted-foreground mt-4">
                  Atendimento de seg. a sex., 8h30 às 18h. Resposta inicial em até 2h úteis. Sem compromisso de contratação.
                </p>
              </div>
            )}

            {allFaqs.length > 0 && (
              <div className="mt-12 border-t pt-8">
                <h2 className="text-2xl font-bold mb-6" id="faq-heading">Dúvidas Frequentes sobre {article.title}</h2>
                <div className="space-y-4" data-speakable="faq">
                  {allFaqs.map((faq, i) => (
                    <Card key={i} className="border-border bg-card hover:border-primary/30 transition-colors">
                      <CardContent className="p-5">
                        <h3 className="text-lg font-bold mb-2 text-foreground flex items-start gap-2">
                          <span className="text-primary mt-1 shrink-0">?</span>
                          {faq.q}
                        </h3>
                        <p className="text-muted-foreground leading-relaxed pl-5">{faq.a}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}



            {meta && (
              <>
                <aside id="sobre-autor" aria-labelledby="sobre-autor-heading" className="mt-10 scroll-mt-28 rounded-xl border bg-muted/30 p-6">
                  <h2 id="sobre-autor-heading" className="mb-3 text-xl font-bold">Quem escreveu este artigo</h2>
                  <p className="font-semibold">
                    {authorInfo ? (
                      <Link to={`/blog/autor/${authorInfo.slug}`} rel="author" className="text-primary underline underline-offset-4">{meta.author}</Link>
                    ) : meta.author}
                  </p>
                  {authorInfo && (
                    <>
                      <p className="mt-1 text-sm text-muted-foreground">{authorInfo.role}</p>
                      <p className="mt-3 text-muted-foreground leading-relaxed">{authorInfo.shortBio}</p>
                      <Link to={`/blog/autor/${authorInfo.slug}`} className="mt-3 inline-flex min-h-11 items-center rounded-sm text-primary underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
                        Conhecer a trajetória e os artigos de {authorInfo.name}
                      </Link>
                    </>
                  )}
                  <p className="mt-3 text-sm text-muted-foreground">
                    Conteúdo informativo; coberturas, custos e regras dependem do produto e das condições vigentes.
                    {" "}<Link to="/contato" className="text-primary underline underline-offset-4">Pedir esclarecimento ou sugerir uma correção</Link>.
                  </p>
                </aside>
                <EditorialNextSteps topic={getEditorialTopic(meta.slug, meta.category)} currentPath={`/blog/${meta.slug}`} showArticles={false} />
              </>
            )}

            {/* Tags com busca direta pelo assunto */}
            {meta && meta.tags.length > 0 && (
              <nav aria-label="Assuntos deste artigo" className="mt-8 flex flex-wrap gap-2">
                {meta.tags.map(tag => (
                  <Link key={tag} to={`/blog?q=${encodeURIComponent(tag)}`} className="inline-flex min-h-11 items-center rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
                    #{tag}
                  </Link>
                ))}
              </nav>
            )}

             {/* Inline Form CTA */}
             {!isTractorPricingArticle && !isConsorcioArticle && (
               <Suspense fallback={null}>
                <BlogFormCTA
                  title="Compare preços em 16+ seguradoras agora"
                  description="Receba seu comparativo personalizado em até 2 horas úteis. Nossos especialistas em Guarulhos ajudam você a economizar sem perder cobertura."
                />
               </Suspense>
             )}
 
             {/* CTA persistente — FINAL do post */}
            <div className="mt-12 p-8 md:p-10 bg-primary text-primary-foreground rounded-xl text-center shadow-elegant">
              <h3 className="text-2xl md:text-3xl font-bold mb-3">{isConsorcioTaxaArticle ? "Compare taxas e custos antes de contratar" : isConsorcioLinhaAmarelaArticle ? "Planeje a expansão do seu parque de máquinas" : isConsorcioEnergiaSolarArticle ? "Planeje a instalação da sua energia solar" : isConsorcioEletricosArticle ? "Planeje sua mudança para a mobilidade elétrica" : isCartaContempladaArticle ? "Planeje sua conquista com mais segurança" : isConsorcioCaminhoesArticle ? "Planeje a renovação dos seus caminhões" : isConsorcioAgroArticle ? "Planeje a renovação das máquinas da sua fazenda" : "Pronto para uma cotação personalizada?"}</h3>
              <p className="text-primary-foreground/80 mb-6 max-w-xl mx-auto">
                {isConsorcioTaxaArticle
                  ? "Confira administração, reserva, seguros, reajustes e o fluxo de pagamentos. Atendimento nacional, sem promessa de economia ou contemplação."
                  : isConsorcioLinhaAmarelaArticle
                  ? "Informe a máquina, o investimento previsto e o prazo da obra. Compare custos, crédito líquido e regras, sem garantia de contemplação."
                  : isConsorcioEnergiaSolarArticle
                  ? "Informe o orçamento do projeto, a conta de luz e quanto pode pagar por mês. Compare custos, reajustes e regras, sem promessa de contemplação."
                  : isConsorcioEletricosArticle
                  ? "Informe o modelo, o crédito desejado e quando pretende trocar de carro. Compare custos, reajustes e regras, sem promessa de contemplação."
                  : isCartaContempladaArticle
                  ? "Compare crédito líquido, custos e regras das administradoras. Atendimento nacional, sem promessa de contemplação ou liberação imediata."
                  : isConsorcioCaminhoesArticle
                  ? "Informe o caminhão ou implemento, o investimento previsto e quando pretende renovar. Compare custos e regras, sem garantia de contemplação."
                  : isConsorcioAgroArticle
                  ? "Informe a máquina, o investimento previsto e o prazo desejado para comparar condições. Contemplação e liberação seguem as regras da administradora."
                  : isTractorPricingArticle
                    ? "Solicite a análise do seu trator, dos implementos e da operação. O preço e as coberturas dependem da avaliação da seguradora."
                    : "Comparamos 16+ seguradoras parceiras e devolvemos a melhor proposta em até 2h úteis. Atendimento humano, sem call center."}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <ExternalLink href={whatsappUrl} onClick={() => trackWhatsAppClick("blog-article-bottom")}
                  aria-label={`Falar no WhatsApp sobre ${insuranceType} — abre em nova aba`}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-[#25D366] text-white text-base font-semibold hover:bg-[#1ebe57] transition-colors"
                >
                  <MessageCircle className="h-5 w-5" /> Falar no WhatsApp
                </ExternalLink>
                <Link
                  to={quoteHref}
                  onClick={() => trackCotacaoClick("blog-article-bottom")}
                  aria-label={isConsorcioArticle ? `Simular ${insuranceType} — abrir página de simulação` : `Pedir cotação de ${insuranceType} — abrir formulário`}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-[hsl(var(--cta))] text-[hsl(var(--cta-foreground))] text-base font-semibold hover:opacity-90 transition-opacity"
                >
                  {isConsorcioArticle ? "Simular Consórcio" : "Pedir Cotação"} <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
               <p className="text-xs text-primary-foreground/60 mt-4">Seg. a sex., 8h30 às 18h. Sem compromisso de contratação.</p>
               <div className="mt-8 pt-6 border-t border-white/10">
                 <p className="text-sm text-white/70 mb-4">{isConsorcioArticle ? "Conheça as modalidades para seu planejamento:" : isTractorPricingArticle ? "Confira como funciona a proteção da máquina e do financiamento:" : "A Patro Seguros é a autoridade máxima em seguros na região. Conheça nosso:"}</p>
                 <Link to={isConsorcioArticle ? "/consorcio" : isTractorPricingArticle ? "/seguro-trator-agricola" : "/seguros-em-guarulhos"}>
                   <Button variant="secondary" className="w-full sm:w-auto rounded-xl">
                     {isConsorcioArticle ? "Conhecer as modalidades de consórcio" : isTractorPricingArticle ? "Conhecer o seguro de trator agrícola" : "Guia Completo de Seguros em Guarulhos"}
                     <ArrowRight className="ml-2 h-4 w-4" />
                   </Button>
                 </Link>
               </div>
            </div>

            {/* Artigos Relacionados */}
            {related.length > 0 && (
              <div className="mt-16">
                <h2 className="text-xl font-bold mb-6">Artigos Relacionados</h2>
                <div className="grid md:grid-cols-3 gap-5">
                  {related.map(rel => (
                    <Link key={rel.slug} to={`/blog/${rel.slug}`}>
                      <Card className="hover:shadow-lg transition-base h-full overflow-hidden group">
                        <div className="aspect-video w-full overflow-hidden">
                          <OptimizedImage
                            src={getArticleImage(rel.slug)}
                            alt={getArticleImageAlt(rel.slug, rel.title)}
                            className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <CardContent className="pt-3">
                          <span className="text-[10px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">{rel.category}</span>
                          <h3 className="text-sm font-semibold mt-2 mb-1">{rel.title}</h3>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{rel.readTime} min</span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section></>}
      </main>
      {/* Fonte preferencial no Google — discreto, antes do rodapé */}
      <div className="border-t bg-muted/20 py-8">
        <div className="container mx-auto px-4">
          <GooglePreferredSource context={`artigo:${slug}`} />
        </div>
      </div>
      <ContextualSeoHub />
      <Suspense fallback={null}>
       {!isEoArticle && <StickyQuoteBar 
         source={`blog:${slug}`} 
         quoteHref={quoteHref}
         ctaLabel={isConsorcioArticle ? "Simular Consórcio" : "Pedir Cotação"}
         whatsappMessage={whatsappMessage}
       />}

      </Suspense>
      <Footer />

    </>
  );
};

export default BlogArticle;
