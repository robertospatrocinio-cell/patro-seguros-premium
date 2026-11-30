import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUpRight, Building2, Boxes, HeartPulse, Landmark, Menu, MessageCircle, Phone, ShieldCheck, Truck, X } from "lucide-react";
import PageMeta from "@/components/PageMeta";
import { COMPANY, WHATSAPP_URL_BASE } from "@/config/company";
import { consultativeNav } from "@/data/homeConsultiva";
import HomeConsultivaEditorial from "@/components/HomeConsultivaEditorial";
import "@/styles/home-consultiva.css";

const business = [
  { name: "Seguro empresarial e patrimonial", text: "Avalie o imóvel, os equipamentos e o estoque de que o negócio depende para funcionar.", path: "/seguro-empresarial", Icon: Building2 },
  { name: "Frotas e operações logísticas", text: "Considere o uso de cada veículo, os trajetos e o impacto de uma parada na operação.", path: "/seguro-frota", Icon: Truck },
  { name: "Responsabilidade civil", text: "Identifique situações em que sua atividade pode causar danos a clientes ou a outros terceiros.", path: "/seguro-rc", Icon: ShieldCheck },
  { name: "Condomínios", text: "Reúna as características da edificação, das áreas comuns e dos serviços sob a gestão do síndico.", path: "/seguro-condominio", Icon: Landmark },
  { name: "Transporte de cargas", text: "Relacione mercadorias, rotas e responsabilidades de quem contrata e de quem transporta.", path: "/seguro-transporte", Icon: Boxes },
  { name: "Saúde e benefícios empresariais", text: "Compare rede, abrangência, regras de adesão e custos conforme o perfil da equipe.", path: "/plano-saude-empresarial", Icon: HeartPulse },
];

export default function HomeConsultivaPreview() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return <div className="hc" id="inicio">
    <PageMeta title="Prévia da página inicial | Patro Seguros" description="Conheça a proposta de atendimento consultivo da Patro para empresas, operações rurais, patrimônios e famílias." canonicalPath="/" noindex skipBreadcrumb />
    <div className="hc-review"><div className="hc-wrap"><span>Prévia para revisão</span><a href={`tel:${COMPANY.telefoneE164}`}><Phone size={13} aria-hidden="true" />{COMPANY.telefone}</a></div></div>
    <header className="hc-header" onKeyDown={e => { if (e.key === "Escape" && open) { setOpen(false); toggle.current?.focus(); } }}>
      <div className="hc-wrap hc-headrow">
        <a href="#inicio" aria-label="Patro Seguros, início"><img src={COMPANY.logoPath} width="251" height="140" className="hc-logo" alt="Patro Seguros" /></a>
        <nav id="hc-nav" aria-label="Navegação principal" className={open ? "hc-nav hc-open" : "hc-nav"}>{consultativeNav.map(([name, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{name}</a>)}</nav>
        <a className="hc-headcta" href={WHATSAPP_URL_BASE}>Fale com um consultor <ArrowUpRight size={16} aria-hidden="true" /></a>
        <button ref={toggle} type="button" className="hc-menu" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-controls="hc-nav" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
    </header>
    <main id="main-content" tabIndex={-1}>
      <section className="hc-wrap hc-hero" aria-labelledby="hc-title">
        <div className="hc-lead"><p className="hc-sign">Protegemos o que você construiu.</p>
          <h1 id="hc-title">Proteção estratégica para o que sua empresa construiu.</h1>
          <p className="hc-deck">A Patro analisa riscos, compara alternativas e orienta a escolha de coberturas para empresas, operações e patrimônios — com acompanhamento próximo em cada etapa.</p>
          <div className="hc-heroactions"><a className="hc-cta" href={WHATSAPP_URL_BASE}><MessageCircle size={18} aria-hidden="true" />Converse com um consultor</a><a className="hc-secondary" href="#empresas">Conheça as soluções para empresas <ArrowDown size={15} aria-hidden="true" /></a></div>
          <a className="hc-familyaccess" href="#familias">Proteção para pessoas e famílias</a>
        </div>
        <figure className="hc-cover"><img src="/images/previa-operacao-logistica.jpg" alt="Caminhão junto às docas de um centro de distribuição, em uma cena ilustrativa" width="1024" height="1024" fetchPriority="high" /><figcaption><span>Patrimônio em operação</span><span>Logística</span></figcaption></figure>
      </section>
      <aside className="hc-trust" aria-label="Identificação da corretora"><div className="hc-wrap"><span><ShieldCheck aria-hidden="true" />{COMPANY.razaoSocial}</span><span>CNPJ {COMPANY.cnpj}</span><Link to="/verificar-susep">Consultar registro na SUSEP <ArrowUpRight size={16} aria-hidden="true" /></Link></div></aside>
      <section id="empresas" className="hc-wrap hc-section"><div className="hc-sectionhead"><div><p className="hc-label">Soluções empresariais</p><h2>O que mantém sua empresa em movimento?</h2></div><p>Comece pelo que faz parte da sua rotina. Cada frente traz perguntas diferentes para a avaliação de riscos.</p></div>
        <div className="hc-solutions">{business.map(({name, text, path, Icon}) => <Link key={path} to={path}><Icon className="hc-solicon" aria-hidden="true" /><h3>{name}</h3><p>{text}</p><ArrowUpRight className="hc-arr" size={18} aria-hidden="true" /></Link>)}</div>
        <a href={WHATSAPP_URL_BASE} className="hc-secondary">Avaliar riscos da minha empresa <ArrowRight size={16} aria-hidden="true" /></a>
      </section>
      <HomeConsultivaEditorial />
    </main>
    <footer className="hc-footer"><div className="hc-wrap"><div className="hc-footgrid"><div><strong>{COMPANY.nomeFantasia}</strong><p>Consultoria em seguros, saúde, gestão de riscos e planejamento patrimonial.</p><address>{COMPANY.endereco.logradouro}, {COMPANY.endereco.numero} – {COMPANY.endereco.complemento}<br />{COMPANY.endereco.bairro}, {COMPANY.endereco.cidade} – {COMPANY.endereco.estadoSigla}</address></div>
      <nav aria-label="Navegação do rodapé">{consultativeNav.map(([name, href]) => <a key={href} href={href}>{name}</a>)}</nav>
      <div><a href={`tel:${COMPANY.telefoneE164}`}>Telefone: {COMPANY.telefone}</a><a href={WHATSAPP_URL_BASE}>WhatsApp: {COMPANY.whatsappFormatado}</a><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a><div className="hc-social">{([['Instagram', COMPANY.redesSociais.instagram], ['LinkedIn', COMPANY.redesSociais.linkedin], ['Facebook', COMPANY.redesSociais.facebook], ['YouTube', COMPANY.redesSociais.youtube]] as const).map(([label, href]) => <a key={label} href={href}>{label}</a>)}</div></div>
    </div><div className="hc-footbase"><span>{COMPANY.razaoSocial}</span><Link to="/politica-privacidade">Política de privacidade</Link></div></div></footer>
  </div>;
}
