import type { ProjectSlug } from "@/config/projects";

type ProjectCopy = {
  category: string;
  kind: "own" | "client";
  stage: string;
  summary: string;
  problem: string;
  features: string[];
  technologies: string[];
  /** Legenda e texto alternativo, na mesma ordem de `projectAssets[slug].shots`. */
  shots: { caption: string; alt: string }[];
  shotsNote: string;
  ctaTitle: string;
};

const demoData = "Telas reais do sistema, preenchidas com dados fictícios para demonstração.";

// Funcionalidades e tecnologias conferidas no código e na documentação de cada projeto.
export const projects: Record<ProjectSlug, ProjectCopy> = {
  docvelium: {
    category: "Gestão para despachantes",
    kind: "own",
    stage: "MVP em preparação para piloto",
    summary: "Sistema web de gestão para despachantes: processos, clientes e veículos, financeiro, agenda e prazos.",
    problem: "O despachante acompanha muitos processos ao mesmo tempo, cada um com documentos, valores e prazo próprio. Quando essas informações ficam espalhadas, fica difícil saber o que vence primeiro e em que etapa cada processo está.",
    features: [
      "Processos organizados por etapa, do recebimento à conclusão",
      "Cadastro de clientes e veículos",
      "Agenda e acompanhamento de prazos, com notificações",
      "Financeiro e relatórios",
      "Lojas parceiras",
      "Usuários com perfis de acesso",
    ],
    technologies: ["React", "TypeScript", "TanStack Start", "Supabase", "Tailwind CSS"],
    shots: [
      { caption: "Painel com prazos, processos ativos e situação por etapa", alt: "Painel do DOCVELIUM com indicadores de prazos críticos, processos ativos, agenda e receita do mês" },
      { caption: "Processos organizados por etapa", alt: "Tela de processos do DOCVELIUM, com cartões distribuídos em colunas por etapa" },
      { caption: "Cadastro de clientes", alt: "Tela de clientes do DOCVELIUM, com cartões de clientes fictícios e seus contatos" },
    ],
    shotsNote: demoData,
    ctaTitle: "Quer conhecer o DOCVELIUM na sua rotina?",
  },
  tgestchurch: {
    category: "Gestão para igrejas",
    kind: "own",
    stage: "Módulos implementados",
    summary: "Sistema de gestão para igrejas: membros, financeiro, pequenos grupos, eventos e ministério infantil.",
    problem: "A igreja cuida de membros, pequenos grupos, eventos, finanças e crianças, muitas vezes em planilhas e conversas separadas. Reunir essas informações facilita o acompanhamento das pessoas e a prestação de contas.",
    features: [
      "Cadastro de membros, com importação de planilha",
      "Financeiro com dízimos, ofertas, despesas e exportação",
      "Doações on-line e página de transparência",
      "Pequenos grupos (PGs)",
      "Eventos com check-in por QR Code",
      "Ministério infantil, com salas e check-in",
      "Ministérios, escalas de voluntários e organograma",
    ],
    technologies: ["React", "TypeScript", "TanStack Start", "Supabase", "Tailwind CSS"],
    shots: [
      { caption: "Visão geral da igreja", alt: "Painel do TGestChurch com membros ativos, pequenos grupos, receitas do mês, eventos e gráfico de receitas e despesas" },
      { caption: "Cadastro de membros", alt: "Lista de membros fictícios no TGestChurch, com telefone e situação" },
      { caption: "Agenda de eventos", alt: "Tela de eventos do TGestChurch com quatro eventos de demonstração" },
    ],
    shotsNote: demoData,
    ctaTitle: "Quer ver como o TGestChurch se aplica à sua igreja?",
  },
  "toledo-terraplanagem": {
    category: "Site institucional",
    kind: "client",
    stage: "Site publicado",
    summary: "Site institucional de uma empresa de terraplanagem, locações e transportes.",
    problem: "Quem procura um serviço de terraplanagem precisa entender o que a empresa faz, onde ela está e como pedir um orçamento.",
    features: ["Apresentação da empresa", "Página de serviços", "Depoimentos", "Localização", "Contato e pedido de orçamento"],
    technologies: ["Construtor de sites com hospedagem gerenciada"],
    shots: [
      { caption: "Página inicial", alt: "Página inicial do site da Toledo Terraplanagem, com o título da empresa, a chamada para pedir orçamento e o texto de apresentação" },
      { caption: "Página de serviços", alt: "Página de serviços da Toledo Terraplanagem, com os textos de nivelamento, escavação, demolição e compactação de solos" },
    ],
    shotsNote: "Capturas do site publicado, com o conteúdo textual do próprio cliente. As fotografias foram omitidas das imagens.",
    ctaTitle: "Sua empresa precisa de um site como este?",
  },
};
