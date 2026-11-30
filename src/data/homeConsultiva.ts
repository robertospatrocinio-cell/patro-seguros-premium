export const HOME_REVIEW_PATH = "/previa/home-consultiva";

export const homePillars = [
  { name: "Seguro Auto", path: "/seguro-auto", description: "Compare franquias, assistência e cobertura para terceiros conforme o uso do seu carro.", action: "Conhecer o Seguro Auto" },
  { name: "Seguro Residencial", path: "/seguro-residencial", description: "Veja como proteger o imóvel e os bens da sua casa, seja ela própria ou alugada.", action: "Conhecer o Seguro Residencial" },
  { name: "Planos de Saúde", path: "/planos-de-saude", description: "Confira quais planos incluem os hospitais que você usa e como a coparticipação afeta o custo.", action: "Conhecer os Planos de Saúde" },
] as const;

export const consultativeNav = [
  ...homePillars.map(({ name, path }) => [name, path] as const),
  ["Empresas", "#empresas"], ["Agronegócio", "#agronegocio"],
  ["Consórcio", "/consorcio"], ["Contato", "#contato"],
] as const;

export const method = [
  ["Entender sua rotina", "Quais hospitais você quer manter no plano? Quem dirige o carro? De quais veículos a empresa depende? As perguntas mudam conforme o que você quer proteger."],
  ["Mapear necessidades e riscos", "O imóvel, os equipamentos, as pessoas e os compromissos assumidos ajudam a definir as prioridades da análise."],
  ["Comparar alternativas", "Para decidir, é preciso ler propostas lado a lado: quais eventos estão previstos, até que limite, com que franquia e quais são as exclusões."],
  ["Acompanhar a contratação", "Com a alternativa escolhida, o próximo passo é conferir a proposta e combinar com a equipe o acompanhamento adequado à sua necessidade."],
] as const;

export const homeReviewFaq = [
  ["Como funciona a análise consultiva?", "A conversa começa pela sua atividade e pelo que você precisa proteger. Esse contexto orienta a comparação das alternativas disponíveis, incluindo limites, franquias e exclusões."],
  ["Como solicito uma avaliação?", "Use o WhatsApp da Patro ou o formulário de contato. Descreva sua necessidade e indique como prefere conversar. O pedido de avaliação não inicia uma cobertura."],
  ["Quais informações devo ter em mãos?", "Para começar, informe sua atividade, a cidade e os bens ou pessoas que deseja considerar. Se já existe uma apólice, diga o que gostaria de rever. A equipe indicará os dados necessários para o seu caso."],
  ["Como posso falar com a equipe?", "Os canais de WhatsApp, telefone, e-mail e formulário estão reunidos no final desta página. Escolha o mais conveniente para explicar sua situação ou tirar uma dúvida."],
  ["Qual a diferença entre a corretora e a seguradora?", "A corretora orienta o cliente e intermedeia a contratação. A seguradora avalia a aceitação do risco e responde pelas coberturas previstas na apólice, de acordo com as condições contratadas."],
] as const;
