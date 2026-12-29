import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MessageCircle, Phone, CheckCircle, Shield, Clock, Users, Star, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageMeta from "@/components/PageMeta";
import OptimizedImage from "@/components/OptimizedImage";
import ExternalLink from "@/components/ExternalLink";
import { trackWhatsAppClick, trackCotacaoClick } from "@/lib/tracking";
import { EMPRESA, WHATSAPP_URL_BASE } from "@/config/empresa";

/** Mesmo @id do schema InsuranceAgency global — vincula cada Review à empresa. */
const REVIEW_ORG_ID = "https://www.patroseguros.com.br/#insurance-agency";

const WHATSAPP_URL = `${WHATSAPP_URL_BASE}?text=Ol%C3%A1%2C%20vim%20pelo%20site%20da%20Patro%20Seguros%20e%20gostaria%20de%20solicitar%20uma%20cota%C3%A7%C3%A3o%20de%20seguro.`;
const logoUrl = "/images/logo-full.webp";

interface Benefit { icon: string; title: string; description: ReactNode; }
interface Testimonial { name: string; role: ReactNode; content: ReactNode; stars: number; }
interface Objection { question: ReactNode; answer: ReactNode; }

interface LandingPageProps {
  title: string;
  headline: ReactNode;
  subheadline: ReactNode;
  painPoints: ReactNode[];
  benefits: Benefit[];
  stats: { value: string; label: string }[];
  testimonials: Testimonial[];
  objections: Objection[];
  ctaText: string;
  ctaUrl?: string;
  urgencyText?: string;
  metaDescription: string;
  heroEmoji: string;
  heroImage?: string;
  priceAnchor?: string;
  guaranteeText?: ReactNode;
  ebookUrl?: string;
  extraSections?: ReactNode;
  /** Torna a LP indexável (por padrão LPs de mídia paga usam noindex). */
  indexable?: boolean;
  /** Imagem absoluta para og:image / twitter:image. */
  ogImage?: string;
  /** Alt da og:image. */
  ogImageAlt?: string;
}

const LandingPageTemplate = ({
  title, headline, subheadline, painPoints, benefits, stats,
  testimonials, objections, ctaText, ctaUrl, urgencyText,
  metaDescription, heroEmoji, heroImage, priceAnchor, guaranteeText, ebookUrl,
  extraSections, indexable = false, ogImage, ogImageAlt,
}: LandingPageProps) => {

  const mainCtaLink = ctaUrl || "/cotacao";
  const isExternal = ctaUrl?.startsWith("http");

  const CtaButton = ({ variant = "primary", size = "lg" }: { variant?: "primary" | "whatsapp"; size?: "lg" | "md" }) => {
    if (variant === "whatsapp") {
      return (
        <ExternalLink href={WHATSAPP_URL} className="w-full sm:w-auto" onClick={() => trackWhatsAppClick(`lp-${title}`)}>
          <Button size={size === "lg" ? "lg" : "default"} className="w-full sm:w-auto rounded-xl h-12 px-8 text-sm bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-white font-semibold shadow-lg">
            <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" /> Chamar no WhatsApp
          </Button>
        </ExternalLink>
      );
    }
    const btn = (
      <Button size={size === "lg" ? "lg" : "default"} className="w-full sm:w-auto rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground h-12 px-8 text-sm font-bold shadow-lg shadow-primary/25 animate-pulse hover:animate-none">
        <ArrowRight className="mr-2 h-4 w-4" aria-hidden="true" /> {ctaText}
      </Button>
    );
    if (isExternal) {
      return <ExternalLink href={mainCtaLink} className="w-full sm:w-auto">{btn}</ExternalLink>;
    }
    return <Link to={mainCtaLink} className="w-full sm:w-auto">{btn}</Link>;
  };

  return (
    <>
      <PageMeta
        title={title}
        description={metaDescription}
        noindex={!indexable}
        ogImage={ogImage}
        ogImageAlt={ogImageAlt}
      />

      {/* Minimal header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b">
        <div className="container mx-auto px-4 flex items-center justify-between h-[4.375rem]">
          <Link to="/">
            <img src={logoUrl} alt="Patro Seguros Guarulhos - Corretora de Seguros" width={251} height={140} className="patro-logo h-[4.375rem] w-auto" loading="eager" decoding="async" />
          </Link>
          <a href={`tel:${EMPRESA.telefone.replace(/\D/g, '')}`} className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            <Phone className="h-4 w-4" /> {EMPRESA.telefone}
          </a>
        </div>
      </header>

      <main id="main-content" className="pt-[4.375rem]">
        {/* HERO — Above the fold */}
        <section className="relative gradient-hero overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,hsla(215,100%,60%,0.15),transparent)]" />
          <div className="container mx-auto px-4 relative">
            <div className="py-16 md:py-24 flex flex-col md:flex-row items-center gap-10">
              <div className="flex-1 text-center md:text-left max-w-xl">
                {!heroImage && <div className="text-5xl mb-5" role="img" aria-label={title}>{heroEmoji}</div>}

                {urgencyText && (
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/20 border border-red-400/40 text-red-300 font-bold text-[11px] uppercase tracking-wider mb-6">
                    <Clock className="h-3.5 w-3.5" /> {urgencyText}
                  </div>
                )}

                <h1 className="text-white text-balance mb-4 font-extrabold leading-tight">
                  {headline}
                </h1>
                <p className="text-base md:text-lg text-white/70 mb-8 max-w-xl leading-relaxed">
                  {subheadline}
                </p>

                {priceAnchor && (
                  <p className="text-white/50 text-sm mb-6">
                    {priceAnchor}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start mb-8">
                  <CtaButton />
                  <CtaButton variant="whatsapp" />
                </div>

                {/* Trust badges inline */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-white/50 text-[11px] uppercase tracking-wider">
                  <span className="flex items-center gap-1.5"><Shield className="h-3.5 w-3.5" /> SUSEP Registrada</span>
                  <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Resposta em 2h</span>
                  <span className="flex items-center gap-1.5"><CheckCircle className="h-3.5 w-3.5" /> 100% Gratuito</span>
                </div>
              </div>

              {heroImage && (
                <div className="flex-1 max-w-md w-full">
                  <OptimizedImage
                    src={heroImage}
                    alt={title}
                    eager
                    className="w-full h-auto rounded-2xl shadow-2xl shadow-black/30 aspect-[4/3]"
                    width={448}
                    height={336}
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* PAIN POINTS — Agitation */}
        <section
          className="py-16 bg-background"
          aria-labelledby="problemas"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 1px auto 700px" }}
        >
          <div className="container mx-auto px-4 max-w-2xl">
            <h2 id="problemas" className="text-center mb-10">
              Você se identifica com alguma dessas situações?
            </h2>
            <ul className="space-y-4 list-none">
              {painPoints.map((pain, i) => (
                <li key={i} className="flex items-start gap-4 bg-destructive/[0.04] border border-destructive/10 rounded-xl p-5">
                  <span className="text-destructive font-bold text-lg mt-0.5" aria-hidden="true">⚠️</span>
                  <p className="text-[15px] text-muted-foreground leading-relaxed">{pain}</p>
                </li>
              ))}
            </ul>
            <p className="text-center mt-8 text-muted-foreground text-sm">
              Se respondeu "sim" para qualquer uma, você <strong className="text-foreground">precisa agir agora</strong>.
            </p>
          </div>
        </section>

        {/* SOCIAL PROOF — Stats */}
        {extraSections && <div className="extra-lp-sections">{extraSections}</div>}

        <section className="border-y bg-muted/30" style={{ contentVisibility: "auto", containIntrinsicSize: "auto 1px auto 160px" }}>
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-border">
              {stats.map((s) => (
                <div key={s.label} className="py-8 text-center">
                  <p className="text-2xl md:text-3xl font-extrabold text-primary tracking-tight font-heading">{s.value}</p>
                  <p className="text-[11px] text-muted-foreground mt-1 uppercase tracking-[0.1em] font-medium">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* BENEFITS — Solution */}
        <section
          className="py-20 bg-background"
          aria-labelledby="beneficios"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 1px auto 900px" }}
        >
          <div className="container mx-auto px-4">
            <div className="text-center mb-14">
              <span className="section-label">Por que a Patro</span>
              <h2 id="beneficios" className="mt-3">O que você ganha com a Patro Seguros</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-5 max-w-4xl mx-auto">
              {benefits.map((b, i) => (
                <div key={i} className="premium-card p-7 text-center">
                  <div className="text-3xl mb-4">{b.icon}</div>
                  <h3 className="text-[15px] font-semibold mb-2">{b.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{b.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MID CTA */}
        <section
          className="py-14 gradient-hero relative overflow-hidden"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 1px auto 320px" }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,hsla(215,100%,60%,0.12),transparent)]" />
          <div className="container mx-auto px-4 text-center relative">
            <h2 className="text-white mb-3 text-xl md:text-2xl font-bold">Não deixe para depois. Proteja-se agora.</h2>
            <p className="text-white/60 text-sm mb-8 max-w-md mx-auto">Cotação gratuita e sem compromisso. Resultado em até 2 horas.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <CtaButton />
              <CtaButton variant="whatsapp" />
            </div>
          </div>
        </section>

        {/* TESTIMONIALS — Social proof */}
        <section
          className="py-20 bg-background"
          aria-labelledby="depoimentos"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 1px auto 700px" }}
        >
          <div className="container mx-auto px-4">
            <div className="text-center mb-14">
              <span className="section-label">Depoimentos</span>
              <h2 id="depoimentos" className="mt-3">Quem contratou, recomenda</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-5 max-w-4xl mx-auto">
              {testimonials.map((t, i) => (
                <article
                  key={i}
                  className="premium-card p-7 flex flex-col"
                  itemScope
                  itemType="https://schema.org/Review"
                >
                  <div
                    itemProp="itemReviewed"
                    itemScope
                    itemType="https://schema.org/InsuranceAgency"
                    itemID={REVIEW_ORG_ID}
                  >
                    <meta itemProp="name" content={EMPRESA.nomeFantasia} />
                    <meta itemProp="url" content={EMPRESA.dominioCanonico} />
                    <meta itemProp="telephone" content={EMPRESA.telefoneE164} />
                  </div>
                  <div
                    className="flex gap-0.5 mb-4"
                    role="img"
                    aria-label={`${t.stars} de 5 estrelas`}
                    itemProp="reviewRating"
                    itemScope
                    itemType="https://schema.org/Rating"
                  >
                    <meta itemProp="ratingValue" content={String(t.stars)} />
                    <meta itemProp="bestRating" content="5" />
                    <meta itemProp="worstRating" content="1" />
                    {Array.from({ length: t.stars }).map((_, j) => (
                      <Star key={j} className="h-3.5 w-3.5 fill-primary text-primary" aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote className="text-[13px] text-muted-foreground leading-relaxed flex-1 mb-5" itemProp="reviewBody">
                    "{t.content}"
                  </blockquote>
                  <div className="flex items-center gap-3 pt-4 border-t">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[11px]">
                      {t.name[0]}
                    </div>
                    <div>
                      <p
                        className="text-[13px] font-semibold"
                        itemProp="author"
                        itemScope
                        itemType="https://schema.org/Person"
                      >
                        <span itemProp="name">{t.name}</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground">{t.role}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* OBJECTIONS — FAQ style */}
        <section
          className="py-20 gradient-surface"
          aria-labelledby="duvidas"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 1px auto 800px" }}
        >
          <div className="container mx-auto px-4 max-w-2xl">
            <div className="text-center mb-14">
              <h2 id="duvidas" className="mt-3">Ainda tem dúvidas?</h2>
            </div>
            <div className="space-y-3">
              {objections.map((obj, i) => (
                <details key={i} className="premium-card group" open={i === 0}>
                  <summary className="flex items-center justify-between p-5 cursor-pointer text-[15px] font-semibold hover:text-primary transition-colors select-none list-none [&::-webkit-details-marker]:hidden">
                    {obj.question}
                    <span className="text-primary/40 ml-4 group-open:rotate-45 transition-transform text-lg font-light flex-shrink-0">+</span>
                  </summary>
                  <div className="px-5 pb-5 -mt-1">
                    <p className="text-sm text-muted-foreground leading-relaxed">{obj.answer}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* EBOOK LINK */}
        {ebookUrl && (
          <section className="py-10 bg-muted/30">
            <div className="container mx-auto px-4">
              <a
                href={ebookUrl}
                className="block max-w-3xl mx-auto rounded-2xl bg-primary text-white p-6 shadow-lg hover:shadow-xl hover:scale-[1.01] transition-all text-center"
              >
                <span className="inline-block text-xs font-semibold text-amber-400 mb-2">🎁 BÔNUS GRATUITO</span>
                <p className="font-heading font-bold text-lg md:text-xl">
                  Baixe o E-book "Guia do Consórcio Desvendado" da Patro Seguros
                </p>
                <p className="text-sm text-white/70 mt-1">Material exclusivo — clique aqui para baixar gratuitamente</p>
              </a>
            </div>
          </section>
        )}
        {guaranteeText && (
          <section className="py-14 bg-background">
            <div className="container mx-auto px-4 max-w-xl text-center">
              <Award className="h-10 w-10 text-primary mx-auto mb-4" />
              <h3 className="text-lg font-bold mb-2">Nossa Garantia</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{guaranteeText}</p>
            </div>
          </section>
        )}

        {/* FINAL CTA — Urgency */}
        <section
          className="py-20 gradient-hero relative overflow-hidden"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 1px auto 500px" }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,hsla(215,100%,60%,0.15),transparent)]" />
          <div className="container mx-auto px-4 text-center relative">
            <h2 className="text-white mb-3 text-2xl md:text-3xl font-extrabold">
              Solicite sua cotação gratuita agora
            </h2>
            <p className="text-white/60 text-sm mb-4 max-w-lg mx-auto">
              Compare as melhores seguradoras em um só lugar. Sem compromisso, sem burocracia.
            </p>
            {urgencyText && (
              <p className="text-red-300 text-xs font-bold uppercase tracking-wider mb-8">
                ⏰ {urgencyText}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
              <CtaButton />
              <CtaButton variant="whatsapp" />
            </div>
            <a href={`tel:${EMPRESA.telefone.replace(/\D/g, '')}`} className="text-white/40 text-sm hover:text-white/60 transition-colors">
              Prefere ligar? <strong className="text-white/60">{EMPRESA.telefone}</strong>
            </a>
          </div>
        </section>

        {/* Mini footer */}
        <footer className="py-8 bg-background border-t">
          <div className="container mx-auto px-4 text-center">
            <img src={logoUrl} alt="Patro Seguros" width={251} height={140} loading="lazy" decoding="async" className="patro-logo h-14 w-auto mx-auto mb-4" />
            <p className="text-[11px] text-muted-foreground">
              Patro Corretora de Seguros — SUSEP nº 212113511 — Guarulhos/SP
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              © {new Date().getFullYear()} Todos os direitos reservados.
            </p>
          </div>
        </footer>
      </main>
    </>
  );
};

export default LandingPageTemplate;
