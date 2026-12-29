import { hubMeta, hubPath, hubSchema } from "../data/aeroportosHub";
import { institutionalSeo } from "../data/institutionalSeo";
import { B2B_INSURER_PAGES, CREDITO_INTENT_PAGES, GARANTIA_INTENT_PAGES, getB2bInsurerMeta } from "../data/b2bVertical";
import { apMeta, apPath, apSchema } from "../data/airportPersonalAccidents";
import { eoMeta, eoPath, eoSchema, eoArticlePath } from "../data/eoDiscovery";
import { ORGANIZATION_SCHEMA } from "../config/company";
import { getDroneSeo } from "@/data/droneAgricolaSeo";
import { CONSORCIO_NATIONAL_PAGES } from "@/data/consorcioNacional";
import { CONSORCIO_INTENT_PAGES } from "@/data/consorcioVertical";
import { consorcioServicosSchema } from "@/data/consorcioServicosSeo";
import { seoLocalPages } from "@/data/seoLocalAutoPages";
import { seoLocalSaudePages } from "@/data/seoLocalSaudePages";
import { seoLocalProdutoBairroPages } from "@/data/seoLocalProdutoBairroPages";
import { seoLocalGuarulhosHub } from "@/data/seoLocalGuarulhosHub";
import { seoLocalBairrosGuarulhos } from "@/data/seoLocalBairrosGuarulhos";

import { seoModeloAutoPages } from "@/data/seoModelosAutoPages";
import { articles as blogArticles, getCategoryBySlug } from "@/lib/blogData";
import { getAuthorBySlug } from "@/lib/blogAuthors";
import { getCanonicalUrl } from "@/lib/canonical";
import { materiais } from "@/data/materiaisData";
import { GUIAS_PILARES } from "@/data/guiasPilaresData";
import { faqCategories } from "@/data/perguntasHubData";
import { perguntasPrioritarias } from "@/data/perguntasPrioritarias";
import { getArticleImage, getArticleImageAlt } from "./blogImages";
import { getBlogCluster } from "@/data/blogClusters";
import { buildBlogClusterCollectionSchema } from "@/lib/collectionPageSchemas";
import { landingPagesData } from "@/data/landingPages";
import { servicePagesContent } from "@/data/seoServiceContent";
import { SEO_HUBS } from "@/data/seoHubs";
import { EMPRESA } from "@/config/empresa";
import { cidadesRegiao, getCidadeRegiao, CIDADES_REGIAO_HUB_PATH } from "@/data/cidadesRegiao";
import { GRANDE_SP_HUB, bairrosSaoPauloAuto } from "@/data/segurosSaoPauloRegional";
import { bairrosGrupoA, residencialBairrosSp, empresarialBairrosSp } from "@/data/segurosSaoPauloProdutos";
import { ATENDIMENTO_NACIONAL_PATH, regioesNacionais, estadosNacionais, cidadesNacionais, regiaoPath, estadoPath, cidadePath } from "@/data/atendimentoNacional";


export interface Metadata {
  title: string;
  description: string;
  canonical: string;
  h1: string;
  ogUrl: string;
  ogType: "website" | "article";
  /** Imagem de compartilhamento da página, também usada no HTML estático. */
  ogImage?: string;
  ogImageAlt?: string;
  /** Título expandido para OG/Twitter (aceitam ~90-110 chars). Usado quando `title` foi truncado para caber em ≤60 do <title>. */
  socialTitle?: string;
  schema?: any;
  b2bParent?: { path: string; label: string; childLabel: string };
  detailedDescription?: string;
  faqs?: { question: string; answer: string }[];
  whoNeeds?: string[];
  whyPatro?: string[];
}

const DOMAIN = "https://www.patroseguros.com.br";
const DEFAULT_GEO_REGION = "BR-SP";
const DEFAULT_GEO_PLACENAME = "Guarulhos, São Paulo";
const ANSWER_READY_TEMPLATE = EMPRESA.posicionamento;

/**
 * Limites rígidos de SEO técnico (auditoria: title_too_long / description_too_long).
 * Title ≤ 60 chars (incluindo sufixo de marca) e Description ≤ 155 chars.
 */
export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MAX = 155;

/**
 * Trunca no limite de palavra, sem reticências, preservando legibilidade.
 * Se o corte ficaria curto demais (palavra muito longa), corta no caractere.
 */
export function clampAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const sliced = text.slice(0, max);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > max * 0.5 ? sliced.slice(0, lastSpace) : sliced).trim();
}

export function clampTitle(title: string): string {
  return clampAtWord(title, SEO_TITLE_MAX);
}

export function clampDescription(description: string): string {
  return clampAtWord(description, SEO_DESCRIPTION_MAX);
}

/**
 * Mapa de rotas /hub-* → slug do SEO_HUBS correspondente, usado para
 * emitir `hasPart` no CollectionPage e passar a checagem do Google Rich
 * Results (requer `hasPart` ou `mainEntity`).
 */
const HUB_PATH_TO_SLUG: Record<string, string> = {
  "/hub-rc": "rc",
  "/hub-empresarial": "empresarial",
  "/hub-patrimonio": "patrimonio",
  "/hub-veiculos": "auto",
  "/hub-vida-saude": "vida-saude",
};

function buildHubHasPart(cleanPath: string) {
  const slug = HUB_PATH_TO_SLUG[cleanPath];
  const hub = slug ? SEO_HUBS.find((h) => h.slug === slug) : undefined;
  const paths = hub?.landingPaths?.slice(0, 12) ?? [];
  if (!paths.length) return undefined;
  return paths.map((href) => ({
    "@type": "WebPage",
    "@id": `${DOMAIN}${href}`,
    "url": `${DOMAIN}${href}`,
    "name": href.replace(/^\//, "").replace(/-/g, " "),
  }));
}

/**
 * Constrói `mainEntity` como `ItemList` referenciando os mesmos itens
 * emitidos em `hasPart` — o Google recomenda `ItemList` para representar
 * a coleção de forma indexável (posições explícitas). Mantemos ambos:
 * `hasPart` para semântica schema.org clássica e `mainEntity` para
 * elegibilidade a rich result de listagem.
 */
function buildHubMainEntity(cleanPath: string) {
  const slug = HUB_PATH_TO_SLUG[cleanPath];
  const hub = slug ? SEO_HUBS.find((h) => h.slug === slug) : undefined;
  const paths = hub?.landingPaths?.slice(0, 12) ?? [];
  if (!paths.length) return undefined;
  
  // Usamos ItemList apenas em páginas de coleção (hubs)
  // O Google exige posições explícitas para evitar erro de Carousel
  return {
    "@type": "ItemList",
    "@id": `${DOMAIN}${cleanPath}#itemlist`,
    "name": hub?.name ?? "Coleção de Seguros",
    "numberOfItems": paths.length,
    "itemListElement": paths.map((href, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "url": `${DOMAIN}${href}`,
      "name": href.replace(/^\//, "").replace(/-/g, " "),
    })),
  };
}

/**
 * Premium metadata para rotas restauradas na Fase 1.
 * Title ≤65, description ≤160, schema dedicado (Service/FAQPage/CollectionPage).
 * Fica antes do fallback genérico para evitar títulos do tipo "Seguro Rc Medicos | Patro".
 */
interface PremiumMeta {
  title: string;
  description: string;
  h1: string;
  serviceType?: string;
  faqs?: { question: string; answer: string }[];
  collection?: boolean;
}

const premiumPages: Record<string, PremiumMeta> = {
  // ===== Responsabilidade Civil Profissional (foco do pedido) =====
  "/seguro-rc-medicos": {
    title: "Seguro RC Médicos | Erro Médico e Processos | Patro",
    description: "Seguro de Responsabilidade Civil para médicos: cobertura para erro médico, processos judiciais, custos de defesa e danos a pacientes. Cotação em 24h.",
    h1: "Seguro RC Profissional para Médicos",
    serviceType: "Seguro de Responsabilidade Civil Profissional Médica",
    faqs: [
      { question: "O que cobre o seguro RC para médicos?", answer: "Cobre indenizações por erro médico, custos de defesa judicial, perícias e danos morais/materiais causados a pacientes no exercício da profissão." },
      { question: "Residentes e plantonistas têm cobertura?", answer: "Sim. A apólice pode ser estruturada por CPF (autônomo) ou por instituição, contemplando residentes, plantonistas e cooperativas médicas." },
      { question: "Cobre processos por atendimento via telemedicina?", answer: "Sim, desde que a modalidade esteja declarada na proposta. A Patro estrutura coberturas específicas para teleconsulta conforme a CFM 2.314/2022." },
    ],
  },
  "/seguro-rc-dentistas": {
    title: "Seguro RC Dentistas e Cirurgiões-Dentistas | Patro",
    description: "Responsabilidade Civil para cirurgiões-dentistas: cobertura para erro odontológico, implantes, ortodontia, estética e defesa em processos no CRO e judicial.",
    h1: "Seguro RC Profissional para Dentistas",
    serviceType: "Seguro de Responsabilidade Civil Profissional Odontológica",
    faqs: [
      { question: "O seguro cobre tratamentos estéticos e implantes?", answer: "Sim. A cobertura contempla implantodontia, ortodontia, harmonização orofacial e procedimentos estéticos, desde que declarados na proposta." },
      { question: "Cobre processos no CRO?", answer: "Sim. Inclui custos de defesa em processos éticos no Conselho Regional de Odontologia e ações cíveis de pacientes." },
      { question: "Vale para clínica com vários dentistas?", answer: "Sim. É possível contratar apólice PJ para a clínica + apólices individuais por CRO dos profissionais." },
    ],
  },
  "/seguro-rc-advogados": {
    title: "Seguro RC Advogados | Erro Profissional e OAB | Patro",
    description: "Seguro de Responsabilidade Civil para advogados e escritórios: cobertura para perda de prazo, erro profissional, processos disciplinares na OAB e defesa judicial.",
    h1: "Seguro RC Profissional para Advogados",
    serviceType: "Seguro de Responsabilidade Civil Profissional Advocatícia",
    faqs: [
      { question: "O seguro cobre perda de prazo processual?", answer: "Sim. A perda de prazo é o sinistro mais comum em RC Advogados e está coberta, incluindo indenização ao cliente e custos de defesa." },
      { question: "Vale para escritório de advocacia (PJ)?", answer: "Sim. A apólice pode ser contratada por escritório/sociedade, cobrindo todos os advogados associados sob o CNPJ." },
      { question: "Cobre processos disciplinares na OAB?", answer: "Sim, inclui custos de defesa em representações no Tribunal de Ética da OAB e ações cíveis movidas por clientes." },
    ],
  },

  // ===== Galpões e Patrimônio =====
  "/seguro-galpao": {
    title: "Seguro Galpão Industrial e Logístico | Patro Seguros",
    description: "Seguro para galpões em Guarulhos, Cumbica e todo o Brasil: incêndio, roubo, vendaval, lucros cessantes e RC operações. Apólices a partir de R$ 2M até R$ 500M.",
    h1: "Seguro Galpão Industrial e Logístico",
    serviceType: "Seguro Patrimonial para Galpões",
  },
  "/seguro-galpoes-industriais": {
    title: "Seguro Galpões Industriais | Riscos Patrimoniais | Patro",
    description: "Cobertura completa para galpões industriais: incêndio, danos elétricos, vendaval, alagamento, roubo de mercadoria e lucros cessantes. Especialista em Cumbica/SP.",
    h1: "Seguro para Galpões Industriais",
    serviceType: "Seguro de Riscos Patrimoniais Industriais",
  },
  "/seguro-armazenagem": {
    title: "Seguro Armazenagem e Estoques | Operador Logístico",
    description: "Seguro para operadores logísticos e armazéns gerais: cobertura para mercadorias de terceiros, RC depositário, incêndio e desvio de carga estática.",
    h1: "Seguro de Armazenagem e Operação Logística",
    serviceType: "Seguro para Operador Logístico",
  },
  "/seguro-condominio-empresarial": {
    title: "Seguro Condomínio Empresarial e Comercial | Patro",
    description: "Seguro obrigatório para condomínios empresariais: incêndio, RC síndico, danos a terceiros, equipamentos e áreas comuns. Cotação com 16+ seguradoras.",
    h1: "Seguro para Condomínio Empresarial",
    serviceType: "Seguro de Condomínio Comercial",
  },
  "/seguro-condominio-residencial": {
    title: "Seguro Condomínio Residencial Obrigatório | Patro",
    description: "Seguro condomínio residencial conforme Lei 4.591/64 e Código Civil: incêndio, RC síndico, danos elétricos, vendaval e equipamentos. Cotação rápida.",
    h1: "Seguro Obrigatório para Condomínio Residencial",
    serviceType: "Seguro de Condomínio Residencial",
  },

  // ===== Agro =====
  "/seguro-trator-agricola": {
    title: "Seguro de Trator Agrícola e Financiado | Patro Seguros",
    description: "Seguro de trator agrícola próprio ou financiado. Compare coberturas, transporte e exigências de penhor rural com atendimento nacional da Patro.",
    h1: "Seguro de trator agrícola para o trabalho e o financiamento",
    serviceType: "Seguro de Máquinas Agrícolas",
  },
  "/seguro-colheitadeira-graos": {
    title: "Seguro de Colheitadeira de Grãos | Patro Seguros",
    description: "Seguro de colheitadeira de grãos: confira plataforma, transporte, coberturas e penhor rural. Atendimento nacional para produtores e prestadores de serviços.",
    h1: "Seguro de colheitadeira de grãos para cada frente de trabalho",
    serviceType: "Seguro de Colheitadeira",
  },
  "/seguro-pulverizador-agricola": {
    title: "Seguro de Pulverizador Agrícola | Patro Seguros",
    description: "Seguro de pulverizador agrícola: confira barras, eletrônica, responsabilidade civil e penhor rural. Atendimento nacional a produtores e prestadores.",
    h1: "Seguro de pulverizador agrícola conforme a operação",
    serviceType: "Seguro de Pulverizador Autopropelido",
  },
  "/seguro-silo-agricola": {
    title: "Seguro Silo e Armazenagem de Grãos | Patro",
    description: "Seguro para silos, armazéns e secadores de grãos: cobertura para incêndio, explosão, combustão espontânea, vendaval e perda de produto armazenado.",
    h1: "Seguro para Silos e Armazenagem de Grãos",
    serviceType: "Seguro de Silos e Armazenagem Agrícola",
  },
  "/seguro-equipamentos-agricolas": {
    title: "Seguro de Equipamentos Agrícolas e Implementos | Patro",
    description: "Seguro de equipamentos agrícolas, implementos, irrigação e GPS. Confira coberturas, documentos e penhor rural com atendimento nacional da Patro.",
    h1: "Seguro de equipamentos agrícolas conforme o uso no campo",
    serviceType: "Seguro de Equipamentos Agrícolas",
  },

  // ===== Consórcio =====
  "/consorcio-carro": {
    title: "Consórcio de Carro | Sem Juros, Lance e Parcelas",
    description: "Consórcio de carro 0km ou seminovo sem juros: parcelas a partir de R$ 350, contemplação por sorteio ou lance. Simulação com administradoras autorizadas.",
    h1: "Consórcio de Carro",
    serviceType: "Consórcio de Veículos Leves",
  },
  "/consorcio-imoveis": {
    title: "Consórcio de Imóveis | Casa, Apto e Terreno",
    description: "Consórcio imobiliário para compra, construção, reforma ou quitação de financiamento. Crédito de R$ 100k a R$ 2M sem juros, com administradoras Top 5.",
    h1: "Consórcio de Imóveis",
    serviceType: "Consórcio Imobiliário",
  },
  "/consorcio-veiculos-pesados": {
    title: "Consórcio Caminhão e Veículos Pesados | Patro",
    description: "Consórcio para caminhão, carreta, ônibus, micro-ônibus e implementos rodoviários. Crédito sem juros para frotistas e transportadores autônomos.",
    h1: "Consórcio de Veículos Pesados e Caminhões",
    serviceType: "Consórcio de Veículos Pesados",
  },

  // ===== Atendimento / Outros =====
  "/central-de-sinistro": {
    title: "Central de Sinistros | Aviso 24h | Patro Seguros",
    description: "Acionou um sinistro? Comunique online ou via WhatsApp (11) 5199-7500. Equipe Patro acompanha vistoria, regulação e indenização até a quitação.",
    h1: "Central de Sinistros Patro Seguros",
    serviceType: "Atendimento e Regulação de Sinistros",
  },
  "/seguro-petshop": {
    title: "Seguro Petshop | Clínicas e Banho & Tosa | Patro",
    description: "Seguro empresarial para petshops, clínicas veterinárias e banho & tosa: incêndio, roubo, equipamentos, RC custódia de animais e perda de receita.",
    h1: "Seguro para Petshop e Clínicas Veterinárias",
    serviceType: "Seguro Empresarial para Petshop",
  },
  "/seguro-motorista-app": {

    title: "Seguro Motorista de App | Uber, 99 e iFood | Patro",
    description: "Seguro com cobertura específica para motoristas de aplicativo (Uber, 99, InDriver) e entregadores: terceiros, passageiros, APP e furto qualificado.",
    h1: "Seguro para Motorista de Aplicativo",
    serviceType: "Seguro Auto para Motorista de App",
    faqs: [
      { question: "O seguro auto para app cobre passageiros?", answer: "Sim, a cobertura de APP (Acidentes Pessoais por Passageiro) é obrigatória e está inclusa em nossas propostas para Uber e 99." },
      { question: "Posso usar seguro normal para trabalhar em app?", answer: "Não é recomendado. As seguradoras podem recusar a indenização se descobrirem o uso remunerado não declarado. Nós ajudamos a regularizar sua apólice." },
    ],
  },
  "/seguro-moto-entregadores-guarulhos": {
    title: "Seguro de Moto para Entregadores em Guarulhos | iFood e 99",
    description: "Cotação de seguro de moto para entregadores de aplicativos em Guarulhos. Proteção contra roubo, furto e assistência 24h para iFood, Keeta e Rappi.",
    h1: "Seguro de Moto para Entregadores de Aplicativos em Guarulhos",
    serviceType: "Seguro de Moto Profissional",
    faqs: [
      { question: "Quem trabalha no iFood pode fazer Seguro de Moto?", answer: "Sim! Trabalhamos com seguradoras que aceitam entregadores de aplicativos, garantindo indenização em caso de roubo ou furto." },
      { question: "O seguro cobre roubo na rua?", answer: "Sim, a cobertura de roubo e furto qualificado é o foco principal para motociclistas profissionais em Guarulhos e São Paulo." },
    ],
  },

  // ===== Hubs (CollectionPage) =====
  "/hub-rc": {
    title: "Seguros de Responsabilidade Civil (RC) | Patro",
    description: "Hub de seguros RC: profissional liberal, empresarial, D&O, eventos, condomínio, construção, transportador. Compare coberturas e cote em 24h.",
    h1: "Hub de Seguros de Responsabilidade Civil",
    collection: true,
  },
  "/hub-empresarial": {
    title: "Seguros Empresariais | PME e Grandes Riscos | Patro",
    description: "Hub de seguros empresariais: galpão, escritório, frota, RC, D&O, cyber, lucros cessantes e benefícios. Atendimento a empresas de diversos portes em Guarulhos/SP.",
    h1: "Hub de Seguros Empresariais",
    collection: true,
  },
  "/hub-patrimonio": {
    title: "Seguros Patrimoniais | Galpão, Casa e Condomínio",
    description: "Hub de seguros patrimoniais: residencial, condomínio, galpão, armazém, equipamentos e obras civis. Cobertura para todos os portes em todo o Brasil.",
    h1: "Hub de Seguros Patrimoniais",
    collection: true,
  },
  "/hub-veiculos": {
    title: "Seguros de Veículos | Auto, Moto, Frota e Pesados",
    description: "Hub de seguros para veículos: auto, moto, caminhão, frota, motorista de app, micro-ônibus e implementos. Compare 16+ seguradoras em uma cotação.",
    h1: "Hub de Seguros de Veículos",
    collection: true,
  },
  "/hub-vida-saude": {
    title: "Seguros de Vida e Saúde | Planos e Previdência",
    description: "Hub de vida, saúde e previdência: vida individual, vida empresarial, plano de saúde PME, odontológico e previdência privada (PGBL/VGBL).",
    h1: "Hub de Seguros de Vida, Saúde e Previdência",
    collection: true,
  },

  // ===== Patro Private (camada premium) =====
  "/patro-private": {
    title: "Patro Private | Seguros Premium em Guarulhos",
    description: "Consultoria em seguros premium para veículos de alto valor, residências, empresários e proteção patrimonial em Guarulhos.",
    h1: "Patro Private: Proteção Patrimonial e Seguros Premium",
    serviceType: "Consultoria em Seguros Premium e Proteção Patrimonial",
    faqs: [
      { question: "O que é a Patro Private?", answer: "É uma vertical consultiva da Patro Seguros dedicada a clientes com patrimônio relevante: análise técnica, comparação entre seguradoras e estrutura de proteção sob medida." },
      { question: "Atende clientes fora de Guarulhos?", answer: "Sim. A sede é em Guarulhos/SP, mas o atendimento Patro Private cobre todo o Brasil para clientes premium." },
      { question: "É preciso ter patrimônio mínimo?", answer: "Não há um valor mínimo declarado. A análise é apropriada para quem busca cobertura técnica e atendimento consultivo, não decisão exclusiva por preço." },
    ],
  },
  "/seguro-auto-premium-guarulhos": {
    title: "Seguro Auto Premium em Guarulhos | Patro",
    description: "Seguro para veículos premium, importados e blindados em Guarulhos. Compare coberturas completas com atendimento consultivo.",
    h1: "Seguro Auto Premium em Guarulhos",
    serviceType: "Seguro Auto para Veículos Premium",
    faqs: [
      { question: "O seguro auto premium é muito mais caro?", answer: "Não necessariamente. O prêmio depende do perfil do condutor, CEP, uso e cobertura. Ajustar cláusulas (em vez de comprar a apólice mais cara) costuma gerar proteção melhor com prêmio equivalente ao convencional." },
      { question: "Vocês trabalham com oficinas autorizadas das montadoras premium?", answer: "Sim. Validamos com cada seguradora a rede referenciada para a marca específica do seu veículo antes de fechar a apólice." },
      { question: "Posso ter cobertura para uso eventual de outro condutor?", answer: "Sim. Pode ser estruturada com condutores nomeados ou cobertura ampla para eventuais." },
    ],
  },
  "/seguro-carros-luxo-guarulhos": {
    title: "Seguro Para Carros de Luxo em Guarulhos | Patro",
    description: "Proteção para Porsche, BMW, Mercedes, Audi, Volvo, Land Rover e veículos de alto valor em Guarulhos.",
    h1: "Seguro para Carros de Luxo em Guarulhos",
    serviceType: "Seguro para Carros de Luxo",
    faqs: [
      { question: "Vocês trabalham com Porsche e Range Rover?", answer: "Sim. Estruturamos apólices para essas e outras marcas premium com seguradoras que possuem rede e regulação compatível." },
      { question: "É possível segurar veículo importado sem FIPE clara?", answer: "Sim, por meio de apólice por valor determinado, com laudo técnico e documentação adequada." },
    ],
  },
  "/seguro-residencial-alto-padrao-guarulhos": {
    title: "Seguro Residencial Alto Padrão | Patro",
    description: "Seguro para casas, apartamentos e condomínios de alto padrão em Guarulhos, com cobertura sob medida e assistência.",
    h1: "Seguro Residencial Alto Padrão em Guarulhos",
    serviceType: "Seguro Residencial para Imóveis de Alto Padrão",
    faqs: [
      { question: "O seguro do prédio cobre minha unidade?", answer: "Não. O seguro do condomínio cobre apenas áreas comuns e a estrutura global. O conteúdo (móveis, eletrônicos) e benfeitorias internas exigem seguro residencial individual." },
      { question: "Casa em condomínio fechado precisa de seguro próprio?", answer: "Sim. O seguro do condomínio cobre áreas comuns e estrutura coletiva, não o conteúdo nem a estrutura privativa da sua residência." },
      { question: "Posso incluir obras de arte e joias?", answer: "Sim, mediante laudo e declaração de itens, com cobertura específica e franquia adequada." },
    ],
  },
  "/seguro-auto-ezze-corinthians": {
    title: "Seguro Auto Ezze Seguros em Guarulhos | Patro Seguros",
    description: "Cote o Seguro Auto Ezze Seguros com a Patro Seguros. A seguradora oficial do Corinthians com atendimento especializado em Guarulhos e Zona Leste.",
    h1: "Seguro Auto Ezze Seguros em Guarulhos",
    serviceType: "Seguro Automotivo Ezze Seguros",
    faqs: [
      { question: "A Ezze Seguros é a seguradora do Corinthians?", answer: "Sim, a Ezze Seguros é patrocinadora oficial do Corinthians, estampando sua marca nos uniformes do clube." },
      { question: "Onde fazer cotação Ezze em Guarulhos?", answer: "Na Patro Seguros, corretora parceira autorizada da Ezze com sede em Guarulhos." },
    ]
  },
  "/seguros-para-empresarios-guarulhos": {
    title: "Seguros Para Empresários em Guarulhos | Patro",
    description: "Proteção para empresários, sócios e executivos: vida, saúde, D&O, RC, cyber, frota, patrimônio e sucessão.",
    h1: "Seguros para Empresários em Guarulhos",
    serviceType: "Consultoria em Seguros para Empresários e Executivos",
    faqs: [
      { question: "Quando D&O passa a fazer sentido?", answer: "Geralmente quando a empresa cresce e o sócio ou administrador toma decisões com impacto financeiro relevante para terceiros, conselheiros ou investidores. Avaliamos caso a caso." },
      { question: "Vocês atendem indústrias em Cumbica?", answer: "Sim. Temos atuação consolidada em galpões e indústrias na região de Cumbica e arredores do Aeroporto de Guarulhos." },
    ],
  },
  "/seguro-carro-blindado-guarulhos": {
    title: "Seguro Para Carro Blindado em Guarulhos | Patro",
    description: "Seguro para veículos blindados em Guarulhos, com análise de perfil, cobertura completa e seguradoras especializadas.",
    h1: "Seguro para Carro Blindado em Guarulhos",
    serviceType: "Seguro para Veículos Blindados",
    faqs: [
      { question: "Qualquer seguradora aceita blindado?", answer: "Não. Algumas seguradoras restringem por região, perfil ou modelo. A Patro consulta as que efetivamente operam essa categoria." },
      { question: "Posso blindar um carro já segurado?", answer: "Sim, mas é necessário comunicar a seguradora, apresentar nota fiscal da blindagem e atualizar a soma segurada e o sublimite de vidros." },
    ],
  },
  "/protecao-patrimonial-familiar-guarulhos": {
    title: "Proteção Patrimonial Familiar | Patro",
    description: "Planejamento de seguros para proteger família, patrimônio, imóveis, veículos, vida e continuidade financeira.",
    h1: "Proteção Patrimonial Familiar em Guarulhos",
    serviceType: "Planejamento Integrado de Proteção Patrimonial Familiar",
    faqs: [
      { question: "Como vocês calculam a soma segurada do seguro de vida?", answer: "A partir de variáveis: dívidas, padrão de vida, tempo de dependência dos filhos, renda do cônjuge e objetivos sucessórios. É uma análise consultiva." },
      { question: "Com que frequência a apólice deve ser revisada?", answer: "Recomendamos revisão anual ou sempre que houver evento relevante: novo filho, mudança de imóvel, novo veículo, mudança de cargo ou de renda." },
    ],
  },
  // ===== Long-tail SEO pages (Estratégia A — top 10 keywords) =====
  "/valor-seguro-byd-dolphin": {
    title: "Valor do Seguro BYD Dolphin 2026 — Preço e Cotação | Patro",
    description: "Valor do seguro BYD Dolphin em 2026: R$ 2.500 a R$ 4.800/ano. Cotação Porto Seguro, Allianz e HDI para elétricos, com cobertura de bateria de tração.",
    h1: "Valor do Seguro BYD Dolphin 2026 — Preço, Cotação e Cobertura",
    serviceType: "Seguro para Carro Elétrico BYD Dolphin",
    faqs: [
      { question: "Quanto custa o seguro do BYD Dolphin em 2026?", answer: "O seguro do BYD Dolphin custa entre R$ 2.500 e R$ 4.800/ano para cobertura compreensiva completa, dependendo da versão (GS/Plus/Mini), CEP, idade do motorista e uso. Cotações reais em Guarulhos ficam próximas de R$ 2.800/ano para o GS em perfil médio." },
      { question: "O seguro do BYD Dolphin cobre a bateria de tração?", answer: "Só cobre integralmente em apólices específicas para elétricos (Porto Seguro Elétricos, HDI Green, Allianz Elétricos, Tokio Marine EV). Apólices convencionais excluem ou limitam a cobertura da bateria — item mais caro do veículo. A Patro valida essa cláusula antes de qualquer contratação." },
      { question: "Qual seguradora é melhor para BYD Dolphin?", answer: "Porto Seguro Elétricos, HDI Green, Allianz Elétricos e Tokio Marine EV têm produtos específicos para BYD Dolphin com cobertura de bateria e rede autorizada. O melhor varia por perfil — a Patro compara todas em uma única cotação." },
      { question: "Posso usar BYD Dolphin para Uber com seguro comum?", answer: "Não. Uso remunerado (Uber, 99, InDriver) exige cláusula específica de uso comercial. Sem essa cláusula, a seguradora nega o sinistro em corrida. A Patro contrata apólice para elétrico + uso remunerado no mesmo produto." },
      { question: "O seguro do Dolphin é mais caro que o de um Onix?", answer: "Em média 10–20% mais caro em 2026, por ser elétrico e ter menos dados de sinistralidade. A diferença tende a diminuir a cada ano. Modelos elétricos com garagem, rastreador e Wallbox têm preço competitivo em relação a hatches turbo do mesmo valor FIPE." },
      { question: "Como fazer cotação de seguro para BYD Dolphin online?", answer: "A Patro Seguros faz a cotação de seguro do BYD Dolphin em 4 seguradoras especializadas em elétricos (Porto Seguro Elétricos, Allianz Elétricos, HDI Green, Tokio Marine EV) em uma única passada. Envie placa/chassi e CEP pelo WhatsApp — o comparativo com preço, franquia e cláusula de bateria chega em até 2h." },
    ],
  },
  "/planos-de-saude-guarulhos-comparativo": {
    title: "Planos de Saúde em Guarulhos 2026 — Comparativo | Patro",
    description: "Comparativo dos melhores planos de saúde em Guarulhos: SulAmérica, Bradesco Saúde, Amil, Hapvida e Porto Saúde. Preços, rede credenciada e coberturas.",
    h1: "Planos de Saúde em Guarulhos — Comparativo Completo 2026",
    serviceType: "Comparativo e Contratação de Planos de Saúde em Guarulhos",
    faqs: [
      { question: "Qual o melhor plano de saúde em Guarulhos?", answer: "Depende do perfil: SulAmérica e Bradesco Saúde lideram em rede credenciada premium; Hapvida e NotreDame Intermédica têm melhor custo-benefício com rede própria; Amil tem forte cobertura nacional. A Patro compara todos com base em CID, faixa etária e uso previsto." },
      { question: "Quanto custa um plano de saúde individual em Guarulhos?", answer: "Em 2026, planos individuais partem de R$ 320/mês (Hapvida, 0–18 anos) e chegam a R$ 2.400/mês (SulAmérica Prestige, 59+ anos). Planos coletivos por adesão (via CNPJ ou entidade) ficam 25–40% mais baratos que os individuais." },
      { question: "Qual plano de saúde tem melhor rede em Guarulhos?", answer: "SulAmérica e Bradesco Saúde têm ampla rede em Guarulhos, incluindo Hospital Stella Maris, Hospital Padre Bento e clínicas na Cidade Maia. Hapvida opera com rede própria (Hospital Hapvida Guarulhos). Amil credencia o Hospital Bosque da Saúde e clínicas em Cumbica." },
      { question: "Existe plano de saúde empresarial a partir de 2 vidas em Guarulhos?", answer: "Sim. Hapvida, NotreDame Intermédica e Bradesco Saúde aceitam PME a partir de 2 vidas (titular + 1 dependente) com CNPJ ativo há 6 meses. Preços 30–50% menores que planos individuais." },
      { question: "Como fazer cotação de plano de saúde em Guarulhos?", answer: "A Patro Seguros cota 5 operadoras (SulAmérica, Bradesco, Amil, Hapvida, NotreDame) em até 2h. Envie CPFs, datas de nascimento e CEP pelo WhatsApp. Retornamos com tabela comparativa de preço, rede, coparticipação e carência." },
    ],
  },
  "/melhor-seguro-para-uber-guarulhos": {
    title: "Melhor Seguro para Uber em Guarulhos 2026 | Patro",
    description: "Melhor seguro para Uber, 99 e InDriver em Guarulhos: cláusula de uso remunerado obrigatória, cobertura para passageiro e preço a partir de R$ 2.400/ano.",
    h1: "Melhor Seguro para Uber em Guarulhos — Cláusula de App Obrigatória",
    serviceType: "Seguro Auto para Motorista de Aplicativo (Uber, 99, InDriver)",
    faqs: [
      { question: "Qual o melhor seguro para motorista de Uber em Guarulhos?", answer: "Porto Seguro Motoristas de App, Allianz Mobilidade, HDI 4 Rodas e Azul Seguros têm produtos específicos para Uber/99 com cláusula de uso remunerado, cobertura para passageiro e franquia reduzida. A Patro compara todas em uma única cotação." },
      { question: "Quanto custa o seguro para Uber em Guarulhos?", answer: "Em 2026, entre R$ 2.400 e R$ 4.200/ano para cobertura compreensiva com cláusula de app. Onix, HB20 e Kwid ficam próximos de R$ 2.400; Corolla, Yaris e Civic chegam a R$ 4.200 dependendo do perfil do motorista." },
      { question: "Seguro comum cobre corrida de Uber?", answer: "Não. Sem cláusula expressa de uso remunerado, a seguradora nega qualquer sinistro ocorrido durante uma corrida de aplicativo. É a principal causa de sinistros negados para motoristas de app em Guarulhos." },
      { question: "Preciso avisar a seguradora que dirijo para Uber?", answer: "Sim, obrigatoriamente. Omitir uso remunerado configura má-fé na contratação e permite à seguradora rescindir a apólice e negar sinistros — mesmo os que não aconteceram em corrida." },
      { question: "Como contratar seguro para Uber em Guarulhos?", answer: "A Patro Seguros cota 4 seguradoras com produto para app (Porto, Allianz, HDI, Azul) em até 2h. Envie placa e CNH categoria B/EAR pelo WhatsApp — o comparativo com preço, franquia e cláusula de app chega no mesmo dia." },
    ],
  },
  "/cotacao-seguro-residencial-online": {
    title: "Cotação Seguro Residencial Online em 5 min | Patro",
    description: "Cotação de seguro residencial online em 5 minutos: 6 seguradoras (Porto, Bradesco, Allianz, HDI, Mapfre, Tokio) comparadas com preço, franquia e cobertura.",
    h1: "Cotação de Seguro Residencial Online — 6 Seguradoras em 5 Minutos",
    serviceType: "Cotação Online de Seguro Residencial",
    faqs: [
      { question: "Como fazer cotação de seguro residencial online?", answer: "Envie CEP, área construída, valor do imóvel e conteúdo (móveis, eletrônicos) pelo WhatsApp da Patro Seguros. Cotamos em 6 seguradoras (Porto, Bradesco, Allianz, HDI, Mapfre, Tokio Marine) e enviamos o comparativo em até 2h." },
      { question: "Quanto custa o seguro residencial em Guarulhos?", answer: "Em 2026, entre R$ 450 e R$ 1.800/ano para imóvel de R$ 400 mil com conteúdo de R$ 80 mil e coberturas essenciais (incêndio, roubo, danos elétricos, vendaval). Casas com alarme e cerca elétrica pagam 15–25% menos." },
      { question: "Cotação online de seguro residencial é confiável?", answer: "Sim, quando feita via corretora habilitada pela SUSEP. A Patro Seguros (SUSEP 212113511) faz cotação online consultando as tabelas oficiais das seguradoras e envia a apólice digital assinada — juridicamente idêntica à contratação presencial." },
      { question: "Preciso ir até a corretora para contratar?", answer: "Não. Toda a contratação é 100% digital: cotação, escolha da apólice, assinatura eletrônica e envio da apólice em PDF. Se preferir, atendemos presencialmente na Cidade Maia, Guarulhos/SP." },
      { question: "Qual a diferença entre seguro residencial e do condomínio?", answer: "O seguro do condomínio cobre áreas comuns (fachada, elevadores, hall, estrutura coletiva). O seguro residencial cobre sua unidade autônoma: paredes internas, piso, forro, conteúdo (móveis, eletrônicos) e responsabilidade civil familiar." },
    ],
  },

  // ===== Verticais publicadas recentemente — metadados curados =====
  "/plano-de-saude-guarulhos": {
    title: "Plano de Saúde em Guarulhos | Compare Operadoras",
    description: "Plano de saúde em Guarulhos com Amil, Bradesco Saúde, SulAmérica, Hapvida, Notredame e mais. Individual, familiar, PME e coletivo. Compare em 24h.",
    h1: "Plano de Saúde em Guarulhos",
    serviceType: "Plano de Saúde em Guarulhos",
  },
  "/guias-seguros": {
    title: "Central de Guias de Seguros | Patro Seguros",
    description: "Guias práticos e completos sobre seguros: auto, residencial, empresarial, saúde, vida, agro e consórcio. Referência técnica atualizada da Patro Seguros.",
    h1: "Central de Guias de Seguros",
    serviceType: "Central editorial de guias de seguros",
  },
  "/glossario-seguros": {
    title: "Glossário de Seguros de A a Z | Patro Seguros",
    description: "Glossário completo de termos de seguros: apólice, franquia, sinistro, cobertura, endosso e mais de 60 verbetes explicados em linguagem simples.",
    h1: "Glossário de Seguros",
    serviceType: "Glossário de termos técnicos de seguros",
  },
  "/seguro-de-credito": {
    title: "Seguro de Crédito para Empresas | Patro Seguros",
    description: "Seguro de crédito para vendas a prazo, exportação, indústria e distribuidores. Proteja seu contas a receber contra inadimplência com Allianz, Coface, Atradius.",
    h1: "Seguro de Crédito para Empresas",
    serviceType: "Seguro de Crédito Comercial",
  },
  "/seguro-vistoriadora-veicular": {
    title: "Seguro para Vistoriadora de Veículos | Patro",
    description: "Seguro para empresas de vistoria veicular: RC Profissional, patrimonial, equipamentos, cyber e frota. Coberturas específicas para vistoriadoras credenciadas.",
    h1: "Seguro para Vistoriadora de Veículos",
    serviceType: "Seguro para Vistoriadoras Veiculares",
  },
  "/seguro-sala-comercial-guarulhos": {
    title: "Seguro Sala Comercial em Guarulhos | Patro",
    description: "Seguro para sala comercial em Guarulhos: consultórios, escritórios, advocacia, contabilidade e coworking. Cobertura patrimonial, RC e equipamentos.",
    h1: "Seguro para Sala Comercial em Guarulhos",
    serviceType: "Seguro Empresarial para Salas Comerciais",
  },
  "/seguro-consultorio-guarulhos": {
    title: "Seguro para Consultório em Guarulhos | Patro",
    description: "Seguro para consultório em Guarulhos: médico, odontológico, veterinário, estética e equipamentos. RC Profissional, patrimonial, cyber e LGPD.",
    h1: "Seguro para Consultório em Guarulhos",
    serviceType: "Seguro Empresarial para Consultórios e Clínicas",
  },
  "/seguro-flat-guarulhos": {
    title: "Seguro para Flat em Guarulhos | Residencial e Locação | Patro",
    description: "Seguro para flats residenciais, mobiliados ou locação (Airbnb/temporada) em Guarulhos. Proteção para móveis, eletrônicos e RC. Cotação consultiva.",
    h1: "Seguro para Flat em Guarulhos e SP",
    serviceType: "Seguro Residencial para Flats e Studios",
    faqs: [
      { question: "Seguro residencial cobre flat?", answer: "Sim, mas a aceitação depende do uso (moradia, aluguel tradicional ou temporada). A Patro orienta a escolha do produto correto para cada perfil." },
      { question: "Cobre danos causados por hóspedes?", answer: "Depende do produto e da declaração de uso para temporada. Algumas apólices oferecem coberturas específicas para locadores." },
      { question: "Inquilino ou proprietário deve contratar?", answer: "Depende do contrato. O proprietário protege o imóvel/mobília e o inquilino protege seus bens e RC familiar." },
    ],
  },
  "/seguradoras-parceiras": {
    title: "Seguradoras Parceiras em Guarulhos | Patro Seguros",
    description: "Conheça as seguradoras parceiras da Patro em Guarulhos: Porto, Mapfre, Allianz, Tokio Marine, Azul, Suhai, Bradesco, SulAmérica, HDI e outras.",
    h1: "Seguradoras parceiras da Patro Seguros",
    serviceType: "Corretora com seguradoras parceiras homologadas",
  },
};

function buildPremiumMetadata(cleanPath: string, p: PremiumMeta): Metadata {
  const schema = p.collection
    ? {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": p.h1,
        "description": p.description,
        "url": `${DOMAIN}${cleanPath}`,
        "isPartOf": { "@type": "WebSite", "name": "Patro Seguros", "url": DOMAIN },
        "hasPart": buildHubHasPart(cleanPath),
        "mainEntity": buildHubMainEntity(cleanPath),
        "provider": { "@type": "InsuranceAgency", "name": "Patro Seguros", "url": DOMAIN, "image": `${DOMAIN}/images/logo-full.webp`, "priceRange": "$$", "geo": { "@type": "GeoCoordinates", "latitude": -23.446, "longitude": -46.522 } },
      }
    : {
        "@context": "https://schema.org",
        "@type": "Service",
        "@id": `${DOMAIN}${cleanPath}#service`,
        "name": p.h1,
        "serviceType": p.serviceType || p.h1,
        "description": p.description,
        "url": `${DOMAIN}${cleanPath}`,
        "provider": {
          "@type": "InsuranceAgency",
          "name": "Patro Seguros",
          "url": DOMAIN,
          "telephone": "+55-11-5199-7500",
          "image": `${DOMAIN}/images/logo-full.webp`,
          "priceRange": "$$",
          "geo": { "@type": "GeoCoordinates", "latitude": -23.446, "longitude": -46.522 },
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "Av. Salgado Filho, 2120, Ed. Via Alameda – Sala 219",
            "addressLocality": "Guarulhos",
            "addressRegion": "SP",
            "postalCode": "07115-000",
            "addressCountry": "BR",
          },
        },
        "areaServed": { "@type": "Country", "name": "Brasil" },
      };

  return {
    title: p.title,
    description: p.description,
    canonical: `${DOMAIN}${cleanPath}`,
    h1: p.h1,
    ogUrl: `${DOMAIN}${cleanPath}`,
    ogType: "website",
    faqs: p.faqs,
    schema: p.faqs
      ? [
          schema,
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": p.faqs.map((f) => ({
              "@type": "Question",
              "name": f.question,
              "acceptedAnswer": { "@type": "Answer", "text": f.answer },
            })),
          },
        ]
      : schema,
  };
}

/**
 * Metadados + JSON-LD LocalBusiness das páginas de cidade/região
 * (`/corretora-de-seguros` e `/corretora-de-seguros/:cidade`).
 * O NAP é sempre o do escritório físico em Guarulhos (fonte: EMPRESA).
 */
const CIDADE_NAP = {
  "@type": "PostalAddress",
  streetAddress: `${EMPRESA.endereco.logradouro}, ${EMPRESA.endereco.numero} — ${EMPRESA.endereco.complemento}`,
  addressLocality: EMPRESA.endereco.cidade,
  addressRegion: EMPRESA.endereco.estadoSigla,
  postalCode: EMPRESA.endereco.cep,
  addressCountry: "BR",
};

const CIDADE_OPENING_HOURS = [
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "08:30",
    closes: "18:00",
  },
];

function buildCidadeRegiaoMetadata(cleanPath: string): Metadata | null {
  const url = `${DOMAIN}${cleanPath}`;
  const base = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${url}#localbusiness`,
    legalName: EMPRESA.razaoSocial,
    url,
    telephone: EMPRESA.telefoneE164,
    email: EMPRESA.email,
    image: `${DOMAIN}/images/og-cover.webp`,
    hasMap: EMPRESA.redesSociais.google,
    priceRange: "$$",
    address: CIDADE_NAP,
    geo: { "@type": "GeoCoordinates", latitude: EMPRESA.geo.latitude, longitude: EMPRESA.geo.longitude },
    openingHoursSpecification: CIDADE_OPENING_HOURS,
    sameAs: [
      EMPRESA.redesSociais.google,
      EMPRESA.redesSociais.instagram,
      EMPRESA.redesSociais.facebook,
      EMPRESA.redesSociais.linkedin,
    ],
  };

  if (cleanPath === CIDADES_REGIAO_HUB_PATH) {
    const description = `Corretora de seguros em Guarulhos/SP atendendo ${cidadesRegiao.length} cidades da Grande São Paulo e do Alto Tietê. Endereço, telefone e Google Maps.`;
    return {
      title: "Cidades e Regiões Atendidas | Patro Seguros",
      description,
      canonical: url,
      h1: "Cidades e regiões atendidas pela Patro Seguros",
      ogUrl: url,
      ogType: "website",
      schema: {
        ...base,
        name: `${EMPRESA.nomeFantasia} — Corretora de Seguros`,
        description,
        areaServed: cidadesRegiao.map((c) => ({
          "@type": "City",
          name: c.nome,
          address: { "@type": "PostalAddress", addressLocality: c.nome, addressRegion: c.uf, addressCountry: "BR" },
        })),
      },
    };
  }

  const slug = cleanPath.slice(CIDADES_REGIAO_HUB_PATH.length + 1);
  const cidade = getCidadeRegiao(slug);
  if (!cidade) return null;

  const description = `Corretora de seguros atendendo ${cidade.nome}/${cidade.uf}. ${cidade.resumo} Endereço, telefone e cotação comparada em ${EMPRESA.metricas.seguradorasParceiras} seguradoras.`;

  return {
    title: `Corretora de Seguros em ${cidade.nome} | Patro Seguros`,
    description: description.slice(0, 160),
    canonical: url,
    h1: `Corretora de Seguros em ${cidade.nome}`,
    ogUrl: url,
    ogType: "website",
    faqs: cidade.faqs.map((f) => ({ question: f.pergunta, answer: f.resposta })),
    schema: [
      {
        ...base,
        name: `${EMPRESA.nomeFantasia} — Corretora de Seguros em ${cidade.nome}`,
        description,
        areaServed: {
          "@type": "City",
          name: cidade.nome,
          address: { "@type": "PostalAddress", addressLocality: cidade.nome, addressRegion: cidade.uf, addressCountry: "BR" },
          geo: { "@type": "GeoCoordinates", latitude: cidade.geo.latitude, longitude: cidade.geo.longitude },
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: cidade.faqs.map((f) => ({
          "@type": "Question",
          name: f.pergunta,
          acceptedAnswer: { "@type": "Answer", text: f.resposta },
        })),
      },
    ],
  };
}



function getMetadataForRouteInternal(pathname: string): Metadata | null {
  // Mesmo endereço no HTML estático, no canonical do React e no Open Graph.
  const canonical = getCanonicalUrl(pathname);
  const cleanPath = new URL(canonical).pathname;
  // O HTML inicial e as prévias de compartilhamento usam os dados das páginas B2B.
  const intent = GARANTIA_INTENT_PAGES.find(page => page.path === cleanPath)
    ?? CREDITO_INTENT_PAGES.find(page => page.path === cleanPath);
  const insurer = B2B_INSURER_PAGES.find(page => page.path === cleanPath);
  const b2b = intent ? {
    title: intent.title, description: intent.metaDescription, h1: intent.h1,
  } : insurer ? getB2bInsurerMeta(insurer) : null;
  const page = intent ?? insurer;
  if (b2b && page) {
    const garantia = page.line === "garantia";
    return {
      ...b2b, canonical, ogUrl: canonical, ogType: "website",
      socialTitle: b2b.title,
      detailedDescription: intent?.subtitle ?? page.intro,
      b2bParent: {
        path: garantia ? "/seguro-garantia" : "/seguro-de-credito",
        label: garantia ? "Seguro Garantia" : "Seguro de Crédito",
        childLabel: "navLabel" in page ? page.navLabel : page.insurer,
      },
    };
  }
  const material = materiais.find((item) => item.href === cleanPath);
  if (material) return {
    title: material.title,
    description: material.description,
    h1: material.title,
    canonical,
    ogUrl: canonical,
    ogType: "website",
  };
  const guia = GUIAS_PILARES.find((item) => `/guias/${item.slug}` === cleanPath);
  if (guia) return {
    title: guia.metaTitle,
    description: guia.metaDescription,
    h1: guia.h1,
    canonical,
    ogUrl: canonical,
    ogType: "article",
  };
  const categoria = faqCategories.find((item) => `/perguntas-frequentes-seguros/${item.id}` === cleanPath);
  if (categoria) {
    const reviewed = perguntasPrioritarias.some((item) => item.id === categoria.id);
    return {
      title: reviewed ? `${categoria.title}: dúvidas | Patro Seguros` : `${categoria.title} — Perguntas Frequentes | Patro Seguros`,
      description: reviewed ? categoria.description : `Dúvidas frequentes sobre ${categoria.title.toLowerCase()}: ${categoria.description}`,
      h1: `${categoria.title}: perguntas frequentes`,
      canonical,
      ogUrl: canonical,
      ogType: "website",
    };
  }
  const consortium = [...CONSORCIO_NATIONAL_PAGES, ...CONSORCIO_INTENT_PAGES].find(page => page.path === cleanPath);
  if (consortium) {
    const url = `${DOMAIN}${cleanPath}`;
    return {
      title: consortium.title, description: consortium.metaDescription,
      h1: consortium.h1, canonical: url, ogUrl: url, ogType: "website",
      schema: cleanPath === "/consorcio-servicos" ? consorcioServicosSchema : {
        "@context": "https://schema.org", "@type": "Service", "@id": `${url}#service`,
        url, name: consortium.h1, description: consortium.metaDescription, serviceType: "Consórcio",
        provider: { "@type": "InsuranceAgency", "@id": `${DOMAIN}/#insurance-agency` },
        areaServed: [{ "@type": "Country", name: "Brasil" }],
      },
    };
  }
  const droneMetadata = getDroneSeo(cleanPath);
  if (droneMetadata) return droneMetadata;
  let slug = cleanPath.startsWith("/") ? cleanPath.slice(1) : cleanPath;
  
  const isLP = slug.startsWith("lp/");
  if (isLP) {
    slug = slug.replace("lp/", "");
  }

  // Atendimento nacional: use the same names and descriptions as the rendered
  // pages, not the generic slug fallback (which incorrectly adds Guarulhos).
  if (cleanPath === ATENDIMENTO_NACIONAL_PATH || cleanPath.startsWith(`${ATENDIMENTO_NACIONAL_PATH}/`)) {
    const regiao = regioesNacionais.find((r) => regiaoPath(r.slug) === cleanPath);
    const estado = estadosNacionais.find((e) => estadoPath(e.slug) === cleanPath);
    const cidade = cidadesNacionais.find((c) => cidadePath(c.slug) === cleanPath);
    const national = cleanPath === ATENDIMENTO_NACIONAL_PATH ? {
      title: "Seguros em Todo o Brasil | Patro Seguros",
      description: "Sede em Guarulhos/SP e atendimento remoto em todo o Brasil: seguro rural, drones, frotas, caminhões, empresarial e saúde PME. Peça sua cotação.",
      h1: "Seguros com atendimento em todo o Brasil",
    } : regiao ? {
      title: `${regiao.titulo} | Patro Seguros`,
      description: `${regiao.titulo}: ${regiao.resumo} Atendimento remoto da Patro Seguros, com cotação comparando seguradoras.`,
      h1: regiao.titulo,
    } : estado ? {
      title: `Seguros em ${estado.nome} (${estado.uf}) | Patro Seguros`,
      description: `Seguros em ${estado.nome} (${estado.uf}): rural, máquinas agrícolas, drones, frotas, empresarial e saúde PME. Atendimento remoto da Patro Seguros.`,
      h1: `Seguros em ${estado.nome}`,
    } : cidade ? {
      title: `Seguros em ${cidade.nome} - ${cidade.estado.uf} | Patro Seguros`,
      description: `Seguros em ${cidade.nome} - ${cidade.estado.uf}: rural, máquinas, drones, frotas, empresarial e saúde PME. Cotação remota comparando seguradoras.`,
      h1: `Seguros em ${cidade.nome} - ${cidade.estado.uf}`,
    } : null;
    if (national) return {
      ...national,
      canonical: `${DOMAIN}${cleanPath}`,
      ogUrl: `${DOMAIN}${cleanPath}`,
      ogType: "website",
    };
  }

  // Premium overrides para rotas restauradas (RC, galpões, agro, consórcio, hubs)
  if (!isLP) {
    const premium = premiumPages[cleanPath];
    if (premium) return buildPremiumMetadata(cleanPath, premium);
  }

  // Páginas de cidade/região (NAP + LocalBusiness)
  if (cleanPath === CIDADES_REGIAO_HUB_PATH || cleanPath.startsWith(`${CIDADES_REGIAO_HUB_PATH}/`)) {
    const cidadeMeta = buildCidadeRegiaoMetadata(cleanPath);
    if (cidadeMeta) return cidadeMeta;
  }


  // 1. Home
  if (cleanPath === "/") {
    return {
      title: "Corretora de Seguros em Guarulhos | Patro Seguros",
      description: "Procura uma corretora em Guarulhos? Compare seguro auto, empresarial e planos de saúde com atendimento na Cidade Maia. Solicite sua cotação com a Patro.",
      canonical: DOMAIN,
      h1: "Corretora de Seguros em Guarulhos e Grande São Paulo",
      ogUrl: DOMAIN,
      ogType: "website",
      // NOTE: home não emite schema próprio aqui — o `index.html` já carrega
      // o bloco rico de InsuranceAgency/LocalBusiness + Organization.
      // Emitir aqui criava duplicata com dados conflitantes (sem geo, sem
      // openingHours, sem aggregateRating) que o Google reportava como
      // "Invalid object type for field <parent_node>" no Review snippet.
    };
  }

  // 2. Static Pages Mapping (Commercial/Informative focus) - Only if NOT an LP route
  if (!isLP) {
    const regionalPages: Record<string, { title: string; description: string; h1: string }> = {
      [GRANDE_SP_HUB.path]: {
        title: GRANDE_SP_HUB.title,
        description: GRANDE_SP_HUB.metaDescription,
        h1: GRANDE_SP_HUB.h1,
      },
      "/cotacao-seguro-auto-por-bairro": {
        title: "Cotação de Seguro Auto por Bairro em São Paulo | Patro Seguros",
        description:
          "Compare seguradoras de seguro auto bairro a bairro em São Paulo: veja o que muda em franquia, oficina e danos a terceiros e receba a cotação comentada da Patro Seguros.",
        h1: "Cotação de Seguro Auto por Bairro em São Paulo",
      },
      "/atendimento-digital": {
        title: "Atendimento Digital por WhatsApp e E-mail | Patro Seguros",
        description:
          "Fale com a Patro Seguros por WhatsApp ou e-mail: cotação, contratação e acompanhamento de seguros 100% digitais, com consultores de verdade na sede em Guarulhos.",
        h1: "Atendimento Digital por WhatsApp e E-mail",
      },
      ...Object.fromEntries(
        Object.values(bairrosSaoPauloAuto).map((b) => [
          `/${b.slug}`,
          {
            title: b.title,
            description: b.metaDescription,
            h1: `Seguro Auto em ${b.bairro} – São Paulo`,
          },
        ]),
      ),
      // Hubs de bairro Grupo A (Auto + Residencial + Empresarial)
      ...Object.fromEntries(
        Object.values(bairrosGrupoA).map((b) => [
          `/${b.key}`,
          {
            title: `Seguros em ${b.nome} | Auto, Residencial e Empresarial | Patro Seguros`,
            description: `Seguros em ${b.nome} (${b.regiao}): cotação consultiva de seguro auto, residencial e empresarial com corretora sediada em Guarulhos. Fale com a Patro Seguros.`,
            h1: `Seguros em ${b.nome} – São Paulo`,
          },
        ]),
      ),
      ...Object.fromEntries(
        Object.entries(residencialBairrosSp).map(([key, r]) => [
          `/${r.slug}`,
          {
            title: r.title,
            description: r.metaDescription,
            h1: `Seguro Residencial em ${bairrosGrupoA[key].nome} – São Paulo`,
          },
        ]),
      ),
      ...Object.fromEntries(
        Object.entries(empresarialBairrosSp).map(([key, e]) => [
          `/${e.slug}`,
          {
            title: e.title,
            description: e.metaDescription,
            h1: `Seguro Empresarial em ${bairrosGrupoA[key].nome} – São Paulo`,
          },
        ]),
      ),
    };

    const staticPages: Record<string, { title: string; description: string; h1: string }> = {
      ...regionalPages,
      "/perguntas-frequentes-seguros": {
        title: "Perguntas Frequentes sobre Seguros | Patro Seguros",
        description: "Central de dúvidas da Patro Seguros: auto, empresarial, saúde, consórcio, vida, garantia, crédito, cyber, consultórios e mais.",
        h1: "Perguntas frequentes sobre seguros, planos e consórcios",
      },
      "/materiais-gratuitos-seguros": {
        title: "Materiais Gratuitos sobre Seguros | Patro Seguros",
        description: "Checklists da Patro Seguros para renovar, contratar e revisar seguros, planos, consórcios e proteções empresariais.",
        h1: "Materiais gratuitos da Patro Seguros",
      },
      "/blog": {
        title: "Blog de Seguros em Guarulhos | Patro Seguros",
        description: "Guias da Patro sobre seguro auto, empresarial, saúde, vida, residência e consórcio em Guarulhos. Conteúdo local para escolher melhor.",
        h1: "Blog Patro Seguros",
      },
      "/cotacao": {
        title: "Cotação de Seguro em Guarulhos | Patro Seguros",
        description: "Solicite uma cotação de seguro auto, residencial, vida ou saúde em Guarulhos. Receba comparativo em até 2h.",
        h1: "Solicitar Cotação de Seguro",
      },
      "/corretora-de-seguros-em-guarulhos": {
        title: "Corretora em Guarulhos: Como a Patro Seguros Atende",
        description: "Veja como a Patro Seguros atende famílias e empresas em Guarulhos, da comparação de coberturas entre seguradoras ao apoio em caso de sinistro.",
        h1: "Corretora de Seguros em Guarulhos",
      },
      ...institutionalSeo,
      "/politica-privacidade": {
        title: "Política de Privacidade | Patro Seguros",
        description: "Saiba como a Patro Seguros trata e protege seus dados pessoais conforme a LGPD.",
        h1: "Política de Privacidade",
      },
      "/termos-de-uso": {
        title: "Termos de Uso | Patro Seguros",
        description: "Termos e condições de uso do site da Patro Seguros.",
        h1: "Termos de Uso",
      },
      [eoPath]: eoMeta,
      "/seguro-auto": {
        title: "Seguro Auto em Guarulhos: Compare Cotações | Patro Seguros",
        description: "Compare coberturas, franquias e assistência para seu seguro auto em Guarulhos. Peça uma cotação à Patro e escolha com orientação de um corretor.",
        h1: "Seguro Auto em Guarulhos | Patro Seguros — Compare Propostas",
      },
      "/plano-pet": {
        title: "Plano Petlove para Cães e Gatos | Patro Seguros",
        description: "Compare os planos Petlove para cães e gatos com a Patro Seguros. Confira a rede veterinária da sua cidade, carências e possíveis coparticipações.",
        h1: "Plano Petlove: cuidado para seu cão ou gato, com orientação para escolher",
      },
      "/seguro-moto": {
        title: "Seguro de Moto em Guarulhos: Compare | Patro Seguros",
        description: "Seguro de moto em Guarulhos: compare opções contra roubo, furto e colisão. Confira assistência e franquias antes de contratar. Peça sua cotação.",
        h1: "Seguro moto em Guarulhos com assistência 24 horas",
      },
      "/seguro-vida": {
        title: "Seguro de Vida em Guarulhos: Compare | Patro Seguros",
        description: "Seguro de vida em Guarulhos: compare opções para morte, invalidez e doenças graves. Defina a proteção da sua família com a Patro. Solicite uma cotação.",
        h1: "Seguro de vida em Guarulhos para proteger sua família",
      },
      "/seguro-residencial": {
        title: "Seguro Residencial em Guarulhos | Patro Seguros",
        description: "Seguro residencial em Guarulhos: compare coberturas, franquias e limites para casa ou apartamento. Solicite uma proposta com a Patro Seguros.",
        h1: "Seguro residencial em Guarulhos para casa e apartamento",
      },
      "/seguro-empresarial": {
        title: "Seguro Empresarial em Guarulhos: Cote | Patro Seguros",
        description: "Seguro empresarial em Guarulhos: compare opções para estoque, equipamentos e lucros cessantes. Solicite uma análise das coberturas com a Patro.",
        h1: "Seguro empresarial em Guarulhos para PMEs e indústrias",
      },
      "/seguro-lojas-shopping": {
        title: "Seguro Loja em Shopping: Estoque, RC e Lucros Cessantes",
        description: "Seguro para loja em shopping: estoque, incêndio, roubo, RC e lucros cessantes. Confira as exigências do contrato de locação e peça sua cotação.",
        h1: "Seguro para loja em shopping: proteja estoque e operação",
      },
      "/planos-de-saude": {
        title: "Planos de Saúde em Guarulhos: Compare | Patro Seguros",
        description: "Compare planos de saúde em Guarulhos por rede credenciada, carências e coparticipação. Peça orientação à Patro para você, sua família ou empresa.",
        h1: "Compare Melhores Planos de Saúde em Guarulhos",
      },
      "/seguro-celular": {
        title: "Seguro de Celular | Coberturas e Proteção",
        description: "Conheça o seguro de celular contra roubo, furto qualificado e danos acidentais. Veja coberturas e como contratar com a Patro.",
        h1: "Seguro de Celular",
      },
      "/seguro-motorista-app": {
        title: "Seguro Para Motorista de App | Guia Completo",
        description: "Entenda como funciona o seguro para Uber, 99 e motoristas de aplicativo, com cobertura para veículo, terceiros e passageiros.",
        h1: "Seguro Para Motorista de App",
      },
      "/consorcio": {
        title: "Consórcio: Imóveis, Veículos, Pesados e Serviços | Patro",
        description: "Entenda custos, lances e regras do consórcio de imóveis, veículos, pesados e serviços. Explore o simulador educativo e solicite orientação à Patro.",
        h1: "Consórcio: seus planos merecem uma boa estratégia.",
      },
      "/todos-os-seguros": {
        title: "Todos os Seguros | Catálogo por Perfil | Patro Seguros",
        description: "Catálogo completo de seguros da Patro Seguros para pessoas e famílias, empresas e agronegócio. Compare as opções e solicite sua cotação.",
        h1: "Todos os seguros",
      },
      "/servicos": {
        title: "Serviços | Patro Seguros — Corretora em Guarulhos",
        description: "Conheça todos os serviços da Patro Seguros: seguro auto, vida, residencial, saúde, empresarial, frota, consórcio e agronegócio em Guarulhos.",
        h1: "Nossos Serviços",
      },
      "/faq": {
        title: "Perguntas Frequentes | Patro Seguros",
        description: "Tire suas dúvidas sobre seguros, cotação, apólice, sinistro e coberturas. FAQ completo da Patro Seguros, corretora em Guarulhos.",
        h1: "Perguntas Frequentes",
      },
      "/verificar-susep": {
        title: "Verificar Registro SUSEP | Patro Seguros",
        description: "Verifique o registro SUSEP da Patro Seguros e confirme a habilitação da corretora junto ao órgão regulador de seguros no Brasil.",
        h1: "Verificar Registro SUSEP",
      },
      "/como-comparar-seguradoras-guarulhos": {
        title: "Como Comparar Seguradoras em Guarulhos | Guia",
        description: "Guia passo a passo para comparar seguradoras em Guarulhos: preço, cobertura, franquia, assistência 24h e reputação. Escolha o melhor seguro.",
        h1: "Como Comparar Seguradoras em Guarulhos",
      },
    };

    if (cleanPath === hubPath) return { ...hubMeta, schema: hubSchema };
    if (cleanPath === apPath) return { ...apMeta, schema: apSchema };
    if (cleanPath === eoPath) return { ...eoMeta, schema: eoSchema };
    const staticPage = staticPages[cleanPath];
    if (staticPage) {
      return {
        // Preserve the words that distinguish each city, neighborhood and service.
        // Search engines choose snippet length; never truncate editorial metadata.
        title: staticPage.title,
        description: staticPage.description,
        canonical: `${DOMAIN}${cleanPath}`,
        h1: staticPage.h1,
        ogUrl: `${DOMAIN}${cleanPath}`,
        ogType: "website",
      };
    }
  }

  // 3. Local Pages (Auto, Saúde, Modelos)
  const localConfig = 
    seoLocalPages[slug] || 
    seoLocalSaudePages[slug] ||
    seoLocalProdutoBairroPages[slug] ||
    seoModeloAutoPages[slug] ||
    (cleanPath === "/seguros-guarulhos" ? seoLocalGuarulhosHub : null) ||
    seoLocalBairrosGuarulhos[slug];

  if (localConfig) {
    const title = localConfig.title.includes("Patro") ? localConfig.title : `${localConfig.title} | Patro`;
    const description = localConfig.metaDescription || localConfig.description;
    
    return {
      title,
      description,
      canonical: `${DOMAIN}${cleanPath}`,
      h1: cleanPath === "/seguros-guarulhos" ? "Seguros em Guarulhos por modalidade" : localConfig.title,
      ogUrl: `${DOMAIN}${cleanPath}`,
      ogType: "website",
      detailedDescription: localConfig.detailedDescription,
      faqs: localConfig.faqs,
      whoNeeds: localConfig.whoNeeds,
      whyPatro: localConfig.whyPatro,

      schema: {
        "@context": "https://schema.org",
        "@type": "Service",
        "@id": `${DOMAIN}${cleanPath}#service`,
        "name": localConfig.title,
        "serviceType": localConfig.title,
        "description": description,
        "url": `${DOMAIN}${cleanPath}`,
        "provider": {
          "@type": "InsuranceAgency",
          "@id": `${DOMAIN}/#insurance-agency`,
          "name": "Patro Seguros",
          "url": DOMAIN,
          "image": `${DOMAIN}/images/logo-full.webp`,
          "priceRange": "$$",
          "geo": { "@type": "GeoCoordinates", "latitude": -23.446, "longitude": -46.522 }
        },
        "areaServed": {
          "@type": "City",
          "name": localConfig.city || "Guarulhos"
        }
      }
    };
  }

  // 4. Landing Pages / LP focus (Conversion/Quote focus)
  const lpConfig = landingPagesData[slug];
  if (lpConfig) {
    const title = clampTitle(`${lpConfig.title} | Patro`);
    const rawDesc = lpConfig.metaDescription || lpConfig.description;
    const description = clampDescription(rawDesc);

    return {
      title,
      description,
      canonical: `${DOMAIN}${cleanPath}`,
      h1: lpConfig.title,
      ogUrl: `${DOMAIN}${cleanPath}`,
      ogType: "website",
      detailedDescription: lpConfig.detailedDescription,
      faqs: lpConfig.faqs,
      whoNeeds: lpConfig.whoNeeds,
      whyPatro: lpConfig.whyPatro,
    };
  }

  // 5. Service Content Pages
  const serviceContent = (servicePagesContent as any)[slug];
  if (serviceContent) {
    const baseTitle = slug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    const title = clampTitle(`${baseTitle} | Patro`);
    const description = clampDescription(serviceContent.content);

    return {
      title,
      description,
      canonical: `${DOMAIN}${cleanPath}`,
      h1: baseTitle,
      ogUrl: `${DOMAIN}${cleanPath}`,
      ogType: "website",
      detailedDescription: serviceContent.content,
    };
  }

  // Hubs editoriais têm metadados próprios; não são artigos nem páginas locais genéricas.
  if (cleanPath.startsWith("/blog/cluster/")) {
    const cluster = getBlogCluster(cleanPath.slice("/blog/cluster/".length));
    if (cluster) {
      const articles = blogArticles
        .filter((article) => article.category === cluster.categoryFilter)
        .sort((a, b) => b.date.localeCompare(a.date));
      const featured = articles[0];
      return {
        title: cluster.metaTitle,
        description: cluster.metaDescription,
        h1: cluster.h1,
        canonical: `${DOMAIN}${cleanPath}`,
        ogUrl: `${DOMAIN}${cleanPath}`,
        ogType: "website",
        ogImage: featured ? new URL(getArticleImage(featured.slug), `${DOMAIN}/`).href : undefined,
        ogImageAlt: featured ? `${cluster.title} — ${featured.title}` : cluster.title,
        schema: buildBlogClusterCollectionSchema(cluster, articles),
        faqs: cluster.faqs,
      };
    }
  }

  // Coleções e perfis têm conteúdo próprio, não o título genérico do slug.
  if (cleanPath.startsWith("/blog/categoria/")) {
    const category = getCategoryBySlug(cleanPath.slice("/blog/categoria/".length));
    if (category) return {
      title: `${category} — Artigos | Blog Patro Seguros`,
      description: `Artigos da categoria ${category} no blog da Patro Seguros: guias, dicas e análises sobre ${category.toLowerCase()} para você e sua empresa.`,
      h1: category,
      canonical: `${DOMAIN}${cleanPath}`,
      ogUrl: `${DOMAIN}${cleanPath}`,
      ogType: "website",
    };
  }

  if (cleanPath.startsWith("/blog/autor/")) {
    const author = getAuthorBySlug(cleanPath.slice("/blog/autor/".length));
    if (author) return {
      title: `${author.name} | Blog Patro Seguros`,
      description: author.shortBio,
      h1: author.name,
      canonical: `${DOMAIN}${cleanPath}`,
      ogUrl: `${DOMAIN}${cleanPath}`,
      ogType: "website",
      ogImage: new URL(author.image, `${DOMAIN}/`).href,
      ogImageAlt: `Foto de ${author.name}, ${author.role}`,
    };
  }

  // 6. Blog Posts — preserve the editorial title and excerpt, as on the React page.
  // Length is a review hint, not a reason to remove the distinguishing words.
  if (cleanPath.startsWith("/blog/")) {
    const blogSlug = cleanPath.replace("/blog/", "");
    const post = blogArticles.find(p => p.slug === blogSlug);
    if (post) {
      // Preserva as palavras que distinguem cada artigo, assim como a página React.
      // Comprimento é um alerta editorial, não motivo para cortar automaticamente.
      const fullTitle = post.seoTitle || `${post.title} | Patro Seguros`;
      const image = new URL(cleanPath === eoArticlePath ? "/images/engenharia-aeroportuaria-projetos.jpg" : getArticleImage(blogSlug), `${DOMAIN}/`).href;
      return {
        title: fullTitle,
        description: post.excerpt,
        socialTitle: fullTitle,
        ogImage: image,
        ogImageAlt: cleanPath === eoArticlePath ? post.title : getArticleImageAlt(blogSlug, post.title),
        canonical,
        h1: post.title,
        ogUrl: canonical,
        ogType: "article",
        schema: {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          "@id": `${canonical}#article`,
          "url": canonical,
          "inLanguage": "pt-BR",
          "headline": post.title,
          "description": post.excerpt,
          "image": [image],
          ...(post.date ? { "datePublished": post.date, "dateModified": post.updatedAt || post.date } : {}),
          "author": cleanPath === eoArticlePath || post.author === "Patro Seguros"
            ? { "@type": "Organization", "@id": ORGANIZATION_SCHEMA["@id"], name: post.author }
            : { "@type": "Person", name: post.author },
          "publisher": {
            "@type": "Organization",
            "@id": ORGANIZATION_SCHEMA["@id"],
            "name": ORGANIZATION_SCHEMA.name,
            "logo": { "@type": "ImageObject", "url": `${DOMAIN}/images/logo-full.webp` }
          },
          "mainEntityOfPage": { "@type": "WebPage", "@id": canonical }
        }
      };
    }
  }

  // 6b. Artigos (compartilham slugs com /blog/) — título curto, sem prefixo "Artigos/"
  if (cleanPath.startsWith("/artigos/")) {
    const articleSlug = cleanPath.replace("/artigos/", "");
    const post = blogArticles.find(p => p.slug === articleSlug);
    // Título humanizado do slug, sem o prefixo "artigos/" que gerava
    // "Artigos/carros Mais Roubados..." no fallback genérico.
    const humanTitle = post
      ? post.title
      : articleSlug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    const rawTitle = `${humanTitle} | Patro Seguros`;
    // Alvo ≤60 chars para passar no audit-seo-runtime.
    const title = rawTitle.length > SEO_TITLE_MAX
      ? `${clampAtWord(humanTitle, SEO_TITLE_MAX - " | Patro".length)} | Patro`
      : rawTitle;
    const rawDesc = post?.excerpt
      || `Leia o artigo "${humanTitle}" no blog da Patro Seguros — corretora em Guarulhos especialista em seguros e planos de saúde.`;
    const description = clampDescription(rawDesc);
    // Deduplicação: /artigos/{slug} e /blog/{slug} servem o mesmo conteúdo.
    // A URL canônica oficial (também listada no sitemap) é /blog/{slug}.
    const canonicalUrl = `${DOMAIN}/blog/${articleSlug}`;
    return {
      title,
      description,
      canonical: canonicalUrl,
      h1: humanTitle,
      ogUrl: canonicalUrl,
      ogType: "article",
      // OG/Twitter aceitam títulos maiores — usa o humanTitle completo com sufixo,
      // evitando cortes no meio da palavra que aparecem no <title> (≤60 chars).
      socialTitle: `${humanTitle} | Patro Seguros`,
      ...(post ? {
        schema: {
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": humanTitle,
          "description": post.excerpt,
          "image": [new URL(getArticleImage(articleSlug), `${DOMAIN}/`).href],
          ...(post.date ? { "datePublished": post.date, "dateModified": post.updatedAt || post.date } : {}),
          "author": { "@type": "Person", "name": post.author },
          "publisher": {
            "@type": "Organization",
            "name": "Patro Seguros",
            "logo": { "@type": "ImageObject", "url": `${DOMAIN}/images/logo-full.webp` }
          },
          "mainEntityOfPage": { "@type": "WebPage", "@id": canonicalUrl }
        }
      } : {}),
    };
  }

  // 7. Generic Fallback for all other sitemap routes
  if (slug && slug !== "/") {
    const titleParts = slug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1));
    const pageTitle = titleParts.join(" ");
    const isGuarulhos = slug.includes("guarulhos");
    
    const rawTitle = `${pageTitle}${isGuarulhos ? "" : " em Guarulhos"} | Patro`;
    const title = clampTitle(rawTitle);
    const rawDesc = `Procurando por ${pageTitle.toLowerCase()}? A Patro Seguros é especialista em soluções de proteção em Guarulhos.`;
    const description = clampDescription(rawDesc);

    return {
      title,
      description,
      canonical: `${DOMAIN}${cleanPath}`,
      h1: pageTitle,
      ogUrl: `${DOMAIN}${cleanPath}`,
      ogType: "website",
    };
  }

  return null;
}

/**
 * Mantém os metadados editoriais dos artigos publicados em /blog/ iguais aos
 * da página React, sem remover as palavras que diferenciam títulos e descrições.
 * As demais rotas mantêm o tratamento existente de tamanho.
 */
export function getMetadataForRoute(pathname: string): Metadata | null {
  const meta = getMetadataForRouteInternal(pathname);
  if (!meta) return null;
  const isBlogArticle = meta.ogType === "article" && new URL(meta.canonical).pathname.startsWith("/blog/");
  const title = isBlogArticle ? meta.title : clampTitle(meta.title);
  const description = isBlogArticle ? meta.description : clampDescription(meta.description);
  if ((title !== meta.title || description !== meta.description) && import.meta.env?.DEV) {
    console.warn(
      `[seo] metadados acima do limite em ${pathname}: ` +
      `title ${meta.title.length}→${title.length} chars, description ${meta.description.length}→${description.length} chars. ` +
      `Revise o texto na fonte (máx: title ${SEO_TITLE_MAX}, description ${SEO_DESCRIPTION_MAX}).`
    );
  }
  return { ...meta, title, description };
}
