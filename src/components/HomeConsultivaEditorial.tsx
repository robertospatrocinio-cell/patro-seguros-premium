import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, FileText, MessageCircle } from "lucide-react";
import { WHATSAPP_URL_BASE } from "@/config/company";
import { homeReviewFaq, method } from "@/data/homeConsultiva";
import { formatDate, getArticleMeta } from "@/lib/blogData";

const rural = [["Seguro agrícola", "/seguro-rural"], ["Seguro pecuário", "/seguro-pecuario"], ["Máquinas e equipamentos", "/seguro-maquinas-agricolas"], ["Benfeitorias e patrimônio rural", "/seguro-propriedade-rural"], ["Vida do produtor rural", "/seguro-vida"]] as const;
const family = [["Seguro Auto", "/seguro-auto"], ["Seguro Residencial", "/seguro-residencial"], ["Planos de Saúde", "/planos-de-saude"], ["Seguro de Vida", "/seguro-vida"], ["Consórcio", "/consorcio"], ["Patro Private: veículos e imóveis de alto valor", "/patro-private"]] as const;
const articles = ["checklist-anual-seguros-empresas-guarulhos", "seguro-penhor-rural-maquinas-financiadas", "seguro-empresarial-loja-guarulhos-coberturas"].map(getArticleMeta);

export default function HomeConsultivaEditorial() {
  return <>
    <section id="agronegocio" className="hc-rural"><div className="hc-wrap hc-section hc-split">
      <img width="1536" height="1024" loading="lazy" decoding="async" src="/images/consorcio-pesados-agricola.jpg" alt="Máquinas agrícolas no contexto de uma operação rural" />
      <div><p className="hc-label">Agronegócio</p><h2>Do campo ao patrimônio do produtor.</h2><p>A lavoura tem um ciclo. O rebanho, as máquinas e as instalações têm outros. Conte como a propriedade funciona para avaliar cada necessidade nas condições disponíveis.</p>
        <div className="hc-rowlinks">{rural.map(([label, path]) => <Link key={path} to={path}>{label}<ArrowUpRight size={16} aria-hidden="true" /></Link>)}</div></div>
    </div></section>
    <section id="familias" className="hc-wrap hc-section hc-family"><div><p className="hc-label">Pessoas e famílias</p><h2>O que mudou na sua rotina?</h2><p>A chegada de um filho pode mudar a escolha da rede médica. Uma mudança de endereço pode pedir uma revisão do seguro da casa ou do carro. Conte à Patro o que precisa rever.</p></div><div className="hc-rowlinks">{family.map(([label, path]) => <Link key={path} to={path}>{label}<ArrowUpRight size={16} aria-hidden="true" /></Link>)}</div></section>
    <section className="hc-method"><div className="hc-wrap hc-section"><p className="hc-label">Método Patro</p><h2>Da primeira conversa à decisão.</h2><ol>{method.map(([title, text], i) => <li key={title}><span aria-hidden="true">0{i + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol></div></section>
    <section className="hc-wrap hc-section hc-family"><div><p className="hc-label">Diferenciais</p><h2>Clareza sobre o que você está contratando.</h2></div><div><p>Na análise técnica, duas propostas com o mesmo limite podem levar a decisões diferentes. A franquia, as exclusões e a forma como a atividade foi descrita merecem a mesma atenção que o preço.</p><p>O contato direto com a equipe permite discutir essas diferenças, esclarecer dúvidas e retomar a conversa quando a operação mudar.</p></div></section>
    <section id="conteudos" className="hc-reading"><div className="hc-wrap hc-section"><div className="hc-sectionhead"><div><p className="hc-label">Conteúdos da Patro</p><h2>Leituras para decidir com critério.</h2></div><Link className="hc-secondary" to="/materiais-gratuitos-seguros">Explorar materiais educativos <ArrowRight size={16} aria-hidden="true" /></Link></div>
      <div className="hc-articles">{articles.map(article => article && <article key={article.slug}><p className="hc-label">{article.category}</p><h3><Link to={`/blog/${article.slug}`}>{article.title}</Link></h3><p className="hc-byline">{article.author}<br /><time dateTime={article.updatedAt || article.date}>{formatDate(article.updatedAt || article.date)}</time></p></article>)}</div>
    </div></section>
    <section id="sobre" className="hc-wrap hc-section hc-family"><div><p className="hc-label">Sobre a Patro</p><h2>Conhecimento, confiança e proximidade.</h2></div><div><p>A Patro Seguros é uma corretora sediada em Guarulhos. Aqui, a conversa começa com quem vai usar o seguro ou o plano de saúde. Você pode trazer a apólice da família ou uma proposta para a empresa e discutir o que vale manter ou rever.</p><Link className="hc-secondary" to="/sobre">Conheça a Patro Seguros <ArrowRight size={16} aria-hidden="true" /></Link></div></section>
    <section className="hc-wrap hc-section hc-family hc-faq"><div><h2>Perguntas frequentes</h2></div><div>{homeReviewFaq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <section id="contato" className="hc-contact"><div className="hc-wrap hc-section"><p className="hc-label">Contato</p><h2>O que você quer proteger?</h2><p>Diga se procura um seguro, um plano de saúde ou uma avaliação dos riscos do seu negócio. Um consultor orientará os próximos passos.</p><div className="hc-heroactions"><a className="hc-cta" href={WHATSAPP_URL_BASE}><MessageCircle size={18} aria-hidden="true" />Falar pelo WhatsApp</a><Link className="hc-secondary" to="/contato"><FileText size={17} aria-hidden="true" />Enviar solicitação pelo site</Link></div></div></section>
  </>;
}
