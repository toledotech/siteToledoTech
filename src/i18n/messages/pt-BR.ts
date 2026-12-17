import type { Interest } from "@/lib/diagnosis";

import { institutional } from "./pt-BR-institutional";
import { projects } from "./pt-BR-projects";

const interestLabels: Record<Interest, string> = {
  ai: "Inteligência artificial aplicada",
  automation: "Automação e integração",
  systems: "Desenvolvimento de sistemas",
  consulting: "Consultoria e diagnóstico",
  guidance: "Ainda não sei, preciso de orientação",
};

const ptBR = {
  locale: "pt-BR",
  institutional,
  projects,
  nav: [
    { href: "/", label: "Início" },
    { href: "/solucoes", label: "Soluções" },
    { href: "/sobre", label: "Sobre nós" },
    { href: "/portfolio", label: "Portfólio" },
    { href: "/contato", label: "Contato" },
  ],
  cta: { href: "/contato#diagnostico", label: "Solicitar diagnóstico" },
  ui: {
    skipLink: "Pular para o conteúdo",
    primaryNav: "Navegação principal",
    footerNav: "Navegação do rodapé",
    openMenu: "Abrir menu",
    closeMenu: "Fechar menu",
    pauseMotion: "Pausar animações",
  },
  footer: {
    tagline: "Soluções Integradas em Tecnologia",
    privacy: "Política de privacidade",
    rights: "ToledoTech. Todos os direitos reservados.",
    legal: "Marca comercial de TOLEDO NEGOCIOS DIGITAIS LTDA, CNPJ 30.005.066/0001-35.",
  },
  hero: {
    kicker: "Tecnologia com propósito",
    title: ["Problemas reais.", "Soluções inteligentes."],
    lead: "Transformamos desafios empresariais em oportunidades através de inteligência artificial, automação e soluções tecnológicas personalizadas.",
    secondary: { href: "/solucoes", label: "Conhecer as soluções" },
  },
  challenges: {
    title: "Sua empresa enfrenta algum desses desafios?",
    items: [
      { title: "Processos manuais e repetitivos", description: "Tarefas feitas à mão que consomem o tempo da equipe e abrem espaço para erro." },
      { title: "Sistemas que não se comunicam", description: "A mesma informação digitada em vários lugares e números que não batem." },
      { title: "Atendimento sobrecarregado", description: "Clientes esperando resposta enquanto a equipe repete as mesmas orientações." },
      { title: "Dificuldade para crescer", description: "A operação atual não acompanha o aumento de demanda sem aumentar o retrabalho." },
    ],
  },
  solutions: {
    title: "Tecnologia que transforma negócios",
    lead: "Quatro frentes, combinadas conforme o problema de cada empresa.",
    exampleLabel: "Exemplo ilustrativo",
    board: { bottleneck: "Gargalo", opportunity: "Oportunidade", illustration: "Ilustração" },
    items: [
      {
        id: "inteligencia-artificial",
        title: "Inteligência artificial aplicada",
        description: "Agentes, assistentes virtuais, atendimento automatizado, análise de informações e IA dentro dos processos da empresa.",
        details: ["Assistentes e agentes para atendimento", "Análise de informações e documentos", "IA integrada aos processos existentes"],
        example: "Um assistente responde as perguntas frequentes e encaminha à equipe os casos que exigem decisão.",
      },
      {
        id: "automacao",
        title: "Automação e integração",
        description: "Automação de tarefas repetitivas e de processos, com os seus sistemas trocando informação entre si.",
        details: ["Automação de rotinas", "Integração entre sistemas", "Redução de digitação duplicada"],
        example: "Um pedido registrado uma única vez alimenta o financeiro e o controle de entregas.",
      },
      {
        id: "sistemas",
        title: "Desenvolvimento de sistemas",
        description: "Sistemas personalizados, plataformas web, aplicativos e soluções digitais feitos para a sua operação.",
        details: ["Sistemas sob medida", "Plataformas web", "Aplicativos"],
        example: "Uma plataforma web substitui planilhas soltas por um cadastro único com perfis de acesso.",
      },
      {
        id: "diagnostico",
        title: "Consultoria e diagnóstico tecnológico",
        description: "Identificação de gargalos e oportunidades, análise de processos e planejamento tecnológico.",
        details: ["Mapeamento de gargalos", "Análise de processos", "Plano de prioridades"],
        example: "Antes de propor o desenvolvimento, mapeamos o processo e indicamos por onde começar.",
      },
    ],
  },
  method: {
    title: "Do problema à solução",
    steps: [
      { title: "Entender o negócio", description: "Como a empresa trabalha, o que trava e o que importa resolver." },
      { title: "Identificar oportunidades", description: "Onde a tecnologia gera ganho real e qual é a ordem de prioridade." },
      { title: "Desenvolver a solução", description: "Construção em etapas, com o que foi combinado como referência." },
      { title: "Validar e acompanhar", description: "Uso no dia a dia, ajustes e evolução junto com a empresa." },
    ],
  },
  ecosystem: {
    title: "Um ecossistema. Múltiplas possibilidades.",
    lead: "Seis unidades que se complementam. O ToledoTech HUB, plataforma ainda em planejamento, vai conectar conhecimento, ferramentas, pessoas e oportunidades entre elas.",
    units: [
      { name: "TT Intelligence", description: "Inteligência aplicada, agentes inteligentes, IA generativa e soluções cognitivas." },
      { name: "TT Solutions", description: "Desenvolvimento de sistemas personalizados e soluções digitais empresariais." },
      { name: "TT Products", description: "Produtos próprios, plataformas e softwares ToledoTech." },
      { name: "TT Connect", description: "Conectividade, integração de sistemas e automação de processos." },
      { name: "TT Academy", description: "Educação, capacitação e formação tecnológica." },
      { name: "TT Labs", description: "Pesquisa, experimentação e desenvolvimento de novas tecnologias." },
    ],
  },
  portfolio: {
    title: "Soluções que ganham vida",
    lead: "Produtos próprios e projetos desenvolvidos, cada um no seu estágio atual.",
    previewNotice: "Homologação: textos, capturas e estágios dos projetos aguardam aprovação.",
    stageLabel: "Estágio",
    details: "Ver o projeto",
    groups: [
      { title: "Produtos próprios", kind: "own" },
      { title: "Projetos desenvolvidos", kind: "client" },
    ],
  },
  projectPage: {
    back: "Voltar ao portfólio",
    problemTitle: "O problema",
    featuresTitle: "O que faz",
    technologiesTitle: "Tecnologias",
    galleryTitle: "Por dentro",
    lightbox: {
      title: "Capturas ampliadas",
      image: "Imagem ampliada",
      of: "de",
      previous: "Imagem anterior",
      next: "Próxima imagem",
      zoomIn: "Aumentar zoom",
      zoomOut: "Diminuir zoom",
      reset: "Restaurar tamanho",
      close: "Fechar",
    },
    ctaDescription: "Conte como funciona a sua operação. O formulário leva o nome deste projeto na mensagem.",
    ctaLabel: "Conversar sobre este projeto",
  },
  differentials: {
    title: "Mais que tecnologia. Parceria.",
    items: [
      { title: "Foco em problemas reais", description: "Partimos do desafio da empresa para então escolher a tecnologia." },
      { title: "Personalização", description: "Cada solução é desenhada para a forma como o seu negócio opera." },
      { title: "Qualidade e segurança", description: "Proteção de dados e revisão técnica acompanham o desenvolvimento." },
      { title: "Visão de negócio", description: "As decisões técnicas são avaliadas pelo efeito na operação." },
      { title: "Inovação", description: "Adotamos novas tecnologias quando elas agregam valor à solução." },
    ],
  },
  closing: {
    title: "Qual desafio podemos resolver juntos?",
    description: "Vamos conversar sobre o futuro tecnológico da sua empresa.",
  },
  about: {
    title: "Tecnologia com propósito. Inovação com direção.",
    lead: "A ToledoTech é parceira estratégica na transformação tecnológica das empresas.",
  },
  solutionsPage: {
    title: "Cada negócio tem desafios únicos.",
    lead: "Cada solução deve respeitar essa realidade. Veja as quatro frentes em que atuamos; os exemplos são ilustrativos e não descrevem clientes.",
  },
  portfolioPage: {
    title: "Da ideia à solução",
    lead: "O que construímos para nós e o que desenvolvemos para outras empresas.",
  },
  contact: {
    title: "O próximo passo começa com uma conversa",
    lead: "Conte o desafio da sua empresa. O formulário monta a mensagem e você envia pelo WhatsApp, sem cadastro.",
    directLabel: "Falar direto no WhatsApp",
    formTitle: "Solicitar diagnóstico",
    projectLabel: "Sua mensagem vai indicar o interesse em",
  },
  form: {
    fields: { name: "Seu nome", company: "Empresa", interest: "Interesse", challenge: "Qual é o desafio?" },
    interestPlaceholder: "Selecione uma opção",
    interests: interestLabels,
    errors: {
      name: { required: "Informe seu nome.", tooLong: "Use um nome mais curto." },
      company: { required: "Informe o nome da empresa.", tooLong: "Use um nome mais curto." },
      interest: { required: "Escolha uma opção.", tooLong: "Escolha uma opção." },
      challenge: { required: "Descreva o desafio em poucas linhas.", tooLong: "Resuma em até 800 caracteres." },
    },
    notice: "Ao continuar, você vai para o WhatsApp com a mensagem pronta e decide se envia. Este site não guarda o que você digitar. Não inclua senhas, documentos ou outros dados sensíveis.",
    submit: "Continuar no WhatsApp",
    opened: "A conversa abre em uma nova aba.",
    fallback: "Se não abriu, abra o WhatsApp por este link.",
    noScript: "O formulário precisa de JavaScript. Você pode falar direto pelo WhatsApp:",
  },
  privacy: {
    title: "Política de privacidade",
    lead: "Como este site trata o que você informa.",
    previewNotice: "Homologação: texto a revisar juridicamente antes da publicação. Também falta confirmar a situação cadastral atual da empresa e o prazo de guarda das conversas.",
    sections: [
      { title: "Quem é o responsável", paragraphs: ["O site da marca ToledoTech é mantido por TOLEDO NEGOCIOS DIGITAIS LTDA, CNPJ 30.005.066/0001-35, de Goiânia (GO)."] },
      { title: "O que você informa", paragraphs: ["No formulário de diagnóstico você pode informar nome, empresa, interesse e a descrição de um desafio. Se você chegar ao formulário pela página de um projeto, o nome do projeto entra na mensagem. Não pedimos documentos, senhas nem dados sensíveis, e orientamos a não incluí-los."] },
      { title: "O que acontece com esses dados", paragraphs: ["O site monta uma mensagem no seu próprio navegador e abre o WhatsApp. O site não envia esses dados a nenhum servidor nosso e não os grava em banco de dados.", "O texto segue no endereço do link do WhatsApp, serviço da Meta, e por isso pode ficar no histórico do seu navegador. O WhatsApp trata as informações conforme a política dele. A mensagem só chega até nós se você a enviar por lá."] },
      { title: "Para que usamos", paragraphs: ["Se você enviar a mensagem, usamos as informações para responder ao seu contato e preparar o diagnóstico solicitado. A conversa fica no WhatsApp da ToledoTech enquanto for necessária para esse atendimento."] },
      { title: "Dados técnicos", paragraphs: ["As páginas, as fontes e as imagens são servidas pelo próprio site, sem recursos de terceiros. O serviço de hospedagem pode registrar dados técnicos de acesso, como endereço IP e navegador, para funcionamento e segurança. O site não usa cookies de publicidade nem ferramentas de análise de audiência."] },
      { title: "Seus direitos", paragraphs: ["Pela Lei Geral de Proteção de Dados (Lei 13.709/2018), você pode pedir confirmação do tratamento, acesso, correção ou exclusão dos seus dados, além de informações sobre compartilhamento."] },
    ],
    channel: { lead: "Faça o pedido pelo e-mail", or: "ou pelo WhatsApp" },
  },
  notFound: {
    title: "Página não encontrada",
    description: "O endereço pode ter mudado. Volte ao início para continuar.",
    action: "Ir para o início",
  },
};

export default ptBR;
