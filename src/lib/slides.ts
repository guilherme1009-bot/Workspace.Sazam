import type { PresentationData, Slide, SlideLayout } from "@/types/database";

export interface Theme {
  id: string;
  label: string;
  bg: string;
  bgAccent: string;
  text: string;
  heading: string;
  accent: string;
  muted: string;
  font: string;
}

export const THEMES: Theme[] = [
  {
    id: "azure",
    label: "Azure",
    bg: "#ffffff",
    bgAccent: "#eff6ff",
    text: "#1e293b",
    heading: "#0f172a",
    accent: "#2563eb",
    muted: "#64748b",
    font: "'Inter', system-ui, sans-serif",
  },
  {
    id: "midnight",
    label: "Meia-noite",
    bg: "#0f172a",
    bgAccent: "#1e293b",
    text: "#e2e8f0",
    heading: "#f8fafc",
    accent: "#38bdf8",
    muted: "#94a3b8",
    font: "'Inter', system-ui, sans-serif",
  },
  {
    id: "forest",
    label: "Floresta",
    bg: "#f0fdf4",
    bgAccent: "#dcfce7",
    text: "#14532d",
    heading: "#052e16",
    accent: "#16a34a",
    muted: "#4b5563",
    font: "'Inter', system-ui, sans-serif",
  },
  {
    id: "sunset",
    label: "Pôr do sol",
    bg: "#fff7ed",
    bgAccent: "#ffedd5",
    text: "#7c2d12",
    heading: "#431407",
    accent: "#ea580c",
    muted: "#9a3412",
    font: "'Inter', system-ui, sans-serif",
  },
  {
    id: "rose",
    label: "Rosé",
    bg: "#fff1f2",
    bgAccent: "#ffe4e6",
    text: "#881337",
    heading: "#4c0519",
    accent: "#e11d48",
    muted: "#9f1239",
    font: "'Inter', system-ui, sans-serif",
  },
  {
    id: "slate",
    label: "Ardósia",
    bg: "#f8fafc",
    bgAccent: "#e2e8f0",
    text: "#334155",
    heading: "#0f172a",
    accent: "#475569",
    muted: "#64748b",
    font: "'Inter', system-ui, sans-serif",
  },
];

export function getTheme(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export interface Template {
  id: string;
  label: string;
  description: string;
}

export const TEMPLATES: Template[] = [
  {
    id: "blank",
    label: "Em branco",
    description: "Comece do zero com um slide de título.",
  },
  {
    id: "pitch",
    label: "Apresentação de projeto",
    description: "Problema, solução, mercado, time e próximos passos.",
  },
  {
    id: "report",
    label: "Relatório executivo",
    description: "Resumo, resultados, análise e recomendações.",
  },
  {
    id: "lesson",
    label: "Aula",
    description: "Objetivos, conteúdo, exemplos e exercícios.",
  },
];

export function newSlideId(): string {
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createSlide(layout: SlideLayout = "title-body"): Slide {
  return {
    id: newSlideId(),
    layout,
    title: "",
    body: "",
    image: null,
  };
}

const TEMPLATE_SLIDES: Record<string, Slide[]> = {
  blank: [
    { ...createSlide("title"), title: "Título da apresentação", body: "Seu nome ou subtítulo" },
  ],
  pitch: [
    { ...createSlide("title"), title: "Nome do projeto", body: "Pitch em uma frase" },
    { ...createSlide("title-bullets"), title: "Problema", body: "- Descreva a dor\n- Quem é afetado\n- Por que importa" },
    { ...createSlide("title-bullets"), title: "Solução", body: "- Como resolvemos\n- Diferencial\n- Como funciona" },
    { ...createSlide("title-body"), title: "Mercado", body: "Tamanho, oportunidade e crescimento." },
    { ...createSlide("title-body"), title: "Próximos passos", body: "O que vem agora e o que precisamos." },
  ],
  report: [
    { ...createSlide("title"), title: "Relatório", body: "Período e autor" },
    { ...createSlide("title-body"), title: "Resumo executivo", body: "Visão geral dos principais resultados." },
    { ...createSlide("title-bullets"), title: "Resultados", body: "- Indicador 1\n- Indicador 2\n- Indicador 3" },
    { ...createSlide("title-body"), title: "Recomendações", body: "Próximas ações sugeridas." },
  ],
  lesson: [
    { ...createSlide("title"), title: "Tema da aula", body: "Disciplina e instrutor" },
    { ...createSlide("title-bullets"), title: "Objetivos", body: "- Entender X\n- Aplicar Y\n- Avaliar Z" },
    { ...createSlide("title-body"), title: "Conteúdo", body: "Explique o conceito principal aqui." },
    { ...createSlide("title-body"), title: "Exercícios", body: "Atividades práticas propostas." },
  ],
};

export function createFromTemplate(templateId: string): PresentationData {
  const slides = (TEMPLATE_SLIDES[templateId] ?? TEMPLATE_SLIDES.blank).map((s) => ({
    ...s,
    id: newSlideId(),
  }));
  return { theme: "azure", template: templateId, slides };
}

export const STOCK_IMAGES = [
  "https://images.pexels.com/photos/1181271/pexels-photo-1181271.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/3184339/pexels-photo-3184339.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/3184464/pexels-photo-3184464.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/590022/pexels-photo-590022.jpeg?auto=compress&cs=tinysrgb&w=1200",
];

/**
 * Parses the markdown returned by the AI "presentation" action into a
 * PresentationData. The AI format is: # Title, then ## Slide N headings,
 * each followed by bullet points or a paragraph.
 */
export function parseAiPresentation(markdown: string): PresentationData {
  const lines = markdown.split("\n");
  const slides: Slide[] = [];
  let titleSlide: Slide | null = null;
  let current: Slide | null = null;
  let bodyLines: string[] = [];

  const flush = () => {
    if (current) {
      current.body = bodyLines.join("\n").trim();
      slides.push(current);
    }
    bodyLines = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line) {
      bodyLines.push("");
      continue;
    }
    const h1 = line.match(/^#\s+(.+)$/);
    const h2 = line.match(/^##\s+(?:Slide\s*\d+[:.\-]?\s*)?(.+)$/i);
    if (h1) {
      if (current) flush();
      titleSlide = { ...createSlide("title"), title: h1[1].trim(), body: "" };
      continue;
    }
    if (h2) {
      if (current) flush();
      const heading = h2[1].trim();
      current = { ...createSlide("title-bullets"), title: heading, body: "" };
      continue;
    }
    bodyLines.push(line);
  }
  if (current) flush();

  if (titleSlide) slides.unshift(titleSlide);
  if (slides.length === 0) {
    slides.push({ ...createSlide("title"), title: "Apresentação", body: "" });
  }
  // Infer layout from body content
  for (const s of slides) {
    const hasBullets = s.body.split("\n").some((l) => l.trim().startsWith("-"));
    if (s.layout === "title") continue;
    s.layout = hasBullets ? "title-bullets" : "title-body";
  }
  return { theme: "azure", template: "blank", slides };
}
