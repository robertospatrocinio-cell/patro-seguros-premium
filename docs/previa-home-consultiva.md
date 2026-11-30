# Aprovação da home consultiva

**Onde revisar:** raiz no editor Lovable ou `/previa/home-consultiva` no editor/localhost. Na raiz pública permanece a home anterior. A prévia tem instrução de não indexação, não foi incluída no sitemap nem nos menus públicos. Não promover automaticamente ao publicar outras mudanças.

## O que comparar

- O primeiro contato é com pessoas, famílias e empresas. Seguro Auto, Seguro Residencial e Planos de Saúde têm chamada, descrição e acesso direto na abertura, além de links no menu principal. No celular, os três destaques ficam logo após a apresentação, sem precisar abrir o menu.
- O atalho “Soluções para empresas” leva da abertura às seis especialidades empresariais. A cena logística acompanha essa seção; o agronegócio conserva seção e atalho próprios.
- O método descreve a conversa e os critérios de comparação, sem prometer aceitação ou resultado. Artigos usam autoria e data do catálogo editorial; o contato usa o número oficial e o formulário existente em `/contato`.
- Não se alteraram a home pública, os formulários, o endereço cadastral, a configuração de pixels, os dados estruturados ou as rotas públicas de produtos.

## Decisões da Patro antes de publicar

| Item | Tratamento na prévia | Confirmação necessária |
|---|---|---|
| Endereço | Rua, número, bairro e município da configuração institucional. Sem complemento na prévia; cadastro público intocado. | Confirmar por escrito se é Sala 219 ou Sala 219C antes de atualizar endereço, mapas ou marcações. |
| Identidade visual | Arquivo integral já usado no site, em fundo claro. Sem simular versão horizontal ou aplicar a metálica. | Disponibilizar ou identificar o JPG padrão do kit; para outra aplicação, fornecer o mestre correspondente. Confirmar arquivo de fonte de títulos se Montserrat/Poppins não estiver instalada. |
| Fotografias | Cena logística ilustrativa gerada para a prévia; imagem rural do acervo do projeto. A seção Sobre remete à apresentação existente. | Selecionar e autorizar imagens reais das operações e uma fotografia da equipe para este uso. |
| Confiança | Razão social e CNPJ da fonte institucional `src/config/company.ts`, com link para a página de verificação SUSEP. | Revalidar registro, abrangência, parceiros, experiência e perfis sociais; nenhuma consulta externa foi realizada. |
| Alegações comerciais | Sem 16+ seguradoras, 20 operadoras, 2.500+ clientes, nota 4,9/5, prazos, renovação proativa ou depoimentos. | Para eventual inclusão, indicar fonte, definição, vigência e data de atualização; para depoimentos, autenticidade e autorização. |
| Método e atendimento | Texto proposto a partir do briefing e dos fluxos existentes. Seguro de vida do produtor aponta ao produto geral, sem alegar condições rurais próprias. | Validar as quatro etapas, diferenciais, perguntas frequentes e aplicabilidade por modalidade com a equipe técnica. |

## Verificação pendente em navegador

1. Abrir no celular, tablet e desktop. Conferir que a imagem não esconde texto, o conteúdo não extrapola a largura e o banner de consentimento não impede acesso ao menu ou contato.
2. Percorrer por Tab e Shift+Tab: pular para o conteúdo, abrir/fechar o menu, fechar com Escape, ativar links e abrir FAQ com Enter. Conferir foco visível, contraste e zoom a 200%.
3. Abrir as páginas de produtos e artigos; conferir WhatsApp `(11) 5199-7500`, telefone, e-mail e redes. O formulário é o fluxo real do site: testar entrega e CRM somente com um envio identificado e autorizado.
4. Rodar `e2e/home-consultiva-preview.spec.ts` com o servidor local ou a variável `HOME_PREVIEW_URL` apontando para o editor. A suíte cobre larguras de 360, 768 e 1440 px sem enviar mensagens. Testes, build, desempenho, pixels e serviços externos não foram executados ou medidos nesta edição.
5. Antes de promover à raiz pública, revisar paridade de links indexados, formulário rápido, consentimento e eventos, título, descrição, canonical e conteúdo visível versus marcações da home (especialmente FAQ e avaliações). A aprovação do desenho não aprova automaticamente essas alegações ou a publicação.
