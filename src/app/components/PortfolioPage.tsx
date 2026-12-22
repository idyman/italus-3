import { motion, AnimatePresence } from "motion/react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { IPhoneMockup } from "./iPhoneMockup";
import { CalendarDays, Check, CheckSquare, ChevronLeft, ChevronRight, Clock3, Globe2, Grid3X3, PanelRight, Video } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { MockupItem, Project, PageSettings } from "../App";
import { getProjectTagClassName, getProjectTagStyle } from "./projectTagStyles";
import { projectPath } from "../../lib/routes";
import { BrandsSection } from "./BrandsSection";
import { WORK_TOPICS, displayTitle, hasProjectMedia, projectTitle, projectTags, projectTopics, type WorkTopicId } from "../../lib/projectDisplay";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

interface PortfolioPageProps {
  projects: Project[];
  projectsLoading?: boolean;
  pageSettings: PageSettings;
  onAdminClick: () => void;
  onProjectClick?: (project: Project) => void;
  onCVClick?: () => void;
  onContactClick?: () => void;
  onBookCoffeeClick?: () => void;
  restoreScrollY?: number | null;
}

interface WorkMockupPreviewProps {
  project: Project;
  mockups: MockupItem[];
}

type LanguageCode = "en" | "it" | "de" | "es" | "pt";

const DEFAULT_LANGUAGE: LanguageCode = "en";

const LANGUAGE_NAV_ITEMS: Array<{ code: LanguageCode; label: string }> = [
  { code: "en", label: "English" },
  { code: "it", label: "Italiano" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Español" },
  { code: "pt", label: "Português" },
];

const DEFAULT_HERO_STATS = [
  {
    value: "10+ years",
    label: "Years of professional experience in the fields of design and web development",
  },
  {
    value: "7 trillion",
    label: "Roughly estimated number of pixels moved and ideas discarded",
  },
  {
    value: "9 cities",
    label: "Number of cities I have lived in in recent years",
  },
  {
    value: "4+ years",
    label: "Experience working with Webflow",
  },
];

const CTA_TRANSLATIONS: Record<
  LanguageCode,
  {
    works: string;
    linkedIn: string;
	    contact: string;
	    bookCoffee: string;
    downloadCv: string;
    myCv: string;
    quote: string;
    worksSection: string;
    loadingProjects: string;
    noProjects: string;
    projectSingular: string;
    projectPlural: string;
    clientLabel: string;
    fallbackProject: string;
  }
> = {
  en: {
    works: "Works",
    linkedIn: "My LinkedIn",
	    contact: "Say Hi",
	    bookCoffee: "Book Coffee",
    downloadCv: "Download CV",
    myCv: "My CV",
    quote: "",
    worksSection: "Works",
    loadingProjects: "Loading projects...",
    noProjects: "No Firebase projects found yet.",
    projectSingular: "project",
    projectPlural: "projects",
    clientLabel: "Client",
    fallbackProject: "Firebase project",
  },
  it: {
    works: "Progetti",
    linkedIn: "Il mio LinkedIn",
	    contact: "Scrivimi",
	    bookCoffee: "Caffè virtuale",
    downloadCv: "Scarica CV",
    myCv: "Il mio CV",
    quote:
      "Un essere umano dovrebbe saper cambiare un pannolino, pianificare un'invasione, macellare un maiale, governare una nave, progettare un edificio, scrivere un sonetto, far quadrare i conti, costruire un muro, sistemare un osso, confortare chi sta morendo, prendere ordini, dare ordini, cooperare, agire da solo, risolvere equazioni, analizzare un nuovo problema, spalare letame, programmare un computer, cucinare un buon pasto, combattere con efficienza, morire con coraggio.\n\nLa specializzazione è per gli insetti.",
    worksSection: "Progetti",
    loadingProjects: "Caricamento progetti...",
    noProjects: "Nessun progetto ancora.",
    projectSingular: "progetto",
    projectPlural: "progetti",
    clientLabel: "Cliente",
    fallbackProject: "Progetto Firebase",
  },
  de: {
    works: "Arbeiten",
    linkedIn: "Mein LinkedIn",
	    contact: "Sag Hallo",
	    bookCoffee: "Kaffee buchen",
    downloadCv: "Lebenslauf",
    myCv: "Mein CV",
    quote:
      "Ein Mensch sollte eine Windel wechseln, eine Invasion planen, ein Schwein schlachten, ein Schiff steuern, ein Gebäude entwerfen, ein Sonett schreiben, Konten ausgleichen, eine Mauer bauen, einen Knochen richten, Sterbende trösten, Befehle annehmen, Befehle geben, zusammenarbeiten, allein handeln, Gleichungen lösen, ein neues Problem analysieren, Mist schaufeln, einen Computer programmieren, eine gute Mahlzeit kochen, effizient kämpfen und tapfer sterben können.\n\nSpezialisierung ist etwas für Insekten.",
    worksSection: "Arbeiten",
    loadingProjects: "Projekte werden geladen...",
    noProjects: "Noch keine Projekte vorhanden.",
    projectSingular: "Projekt",
    projectPlural: "Projekte",
    clientLabel: "Kunde",
    fallbackProject: "Firebase-Projekt",
  },
  es: {
    works: "Trabajos",
    linkedIn: "Mi LinkedIn",
	    contact: "Di Hola",
	    bookCoffee: "Café virtual",
    downloadCv: "Descargar CV",
    myCv: "Mi CV",
    quote:
      "Un ser humano debería saber cambiar un pañal, planear una invasión, descuartizar un cerdo, gobernar un barco, diseñar un edificio, escribir un soneto, cuadrar cuentas, construir un muro, acomodar un hueso, consolar a los moribundos, recibir órdenes, dar órdenes, cooperar, actuar solo, resolver ecuaciones, analizar un problema nuevo, palear estiércol, programar un ordenador, cocinar una buena comida, combatir con eficacia y morir con valentía.\n\nLa especialización es para los insectos.",
    worksSection: "Trabajos",
    loadingProjects: "Cargando proyectos...",
    noProjects: "Aún no hay proyectos.",
    projectSingular: "proyecto",
    projectPlural: "proyectos",
    clientLabel: "Cliente",
    fallbackProject: "Proyecto Firebase",
  },
  pt: {
    works: "Trabalhos",
    linkedIn: "Meu LinkedIn",
	    contact: "Diga Oi",
	    bookCoffee: "Café virtual",
    downloadCv: "Baixar CV",
    myCv: "Meu CV",
    quote:
      "Um ser humano deveria saber trocar uma fralda, planejar uma invasão, abater um porco, conduzir um navio, projetar um edifício, escrever um soneto, equilibrar contas, construir um muro, colocar um osso no lugar, confortar os moribundos, receber ordens, dar ordens, cooperar, agir sozinho, resolver equações, analisar um novo problema, remover esterco, programar um computador, cozinhar uma boa refeição, lutar com eficiência e morrer com coragem.\n\nA especialização é para os insetos.",
    worksSection: "Trabalhos",
    loadingProjects: "Carregando projetos...",
    noProjects: "Ainda não há projetos.",
    projectSingular: "projeto",
    projectPlural: "projetos",
    clientLabel: "Cliente",
    fallbackProject: "Projeto Firebase",
  },
};

const TAG_TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {},
  it: {
    "Art Direction": "Direzione Artistica",
    "Automotive / Mobility": "Automotive / Mobilità",
    "B2B Website": "Sito B2B",
    "Brand / Commercial": "Brand / Commerciale",
    "Brand Identity": "Identità di Marca",
    "Campaign Art Direction": "Direzione Artistica Campagna",
    "Conversion": "Conversione",
    "Creative Direction": "Direzione Creativa",
    "Design System": "Sistema di Design",
    "Fashion / Beauty": "Moda / Beauty",
    "FMCG / Lifestyle": "FMCG / Lifestyle",
    "Graphic Design": "Design Grafico",
    "Healthcare": "Salute",
    "Motion / Storytelling": "Motion / Storytelling",
    "Print / Collateral": "Stampa / Materiali",
    "Technology": "Tecnologia",
    "UI Guidelines": "Linee Guida UI",
    "UX Strategy": "Strategia UX",
    "UX/UI Design": "Design UX/UI",
    "Web Design": "Web Design",
    "Wireframe": "Wireframe",
  },
  de: {
    "Art Direction": "Art Direction",
    "Automotive / Mobility": "Automotive / Mobilität",
    "B2B Website": "B2B-Website",
    "Brand / Commercial": "Marke / Kommerziell",
    "Brand Identity": "Markenidentität",
    "Campaign Art Direction": "Kampagnen-Art-Direction",
    "Conversion": "Conversion",
    "Creative Direction": "Kreativdirektion",
    "Design System": "Designsystem",
    "Fashion / Beauty": "Mode / Beauty",
    "FMCG / Lifestyle": "FMCG / Lifestyle",
    "Graphic Design": "Grafikdesign",
    "Healthcare": "Gesundheit",
    "Motion / Storytelling": "Motion / Storytelling",
    "Print / Collateral": "Print / Materialien",
    "Technology": "Technologie",
    "UI Guidelines": "UI-Richtlinien",
    "UX Strategy": "UX-Strategie",
    "UX/UI Design": "UX/UI-Design",
    "Web Design": "Webdesign",
    "Wireframe": "Wireframe",
  },
  es: {
    "Art Direction": "Dirección de Arte",
    "Automotive / Mobility": "Automoción / Movilidad",
    "B2B Website": "Sitio B2B",
    "Brand / Commercial": "Marca / Comercial",
    "Brand Identity": "Identidad de Marca",
    "Campaign Art Direction": "Dirección de Arte de Campaña",
    "Conversion": "Conversión",
    "Creative Direction": "Dirección Creativa",
    "Design System": "Sistema de Diseño",
    "Fashion / Beauty": "Moda / Belleza",
    "FMCG / Lifestyle": "FMCG / Lifestyle",
    "Graphic Design": "Diseño Gráfico",
    "Healthcare": "Salud",
    "Motion / Storytelling": "Motion / Storytelling",
    "Print / Collateral": "Impresos / Materiales",
    "Technology": "Tecnología",
    "UI Guidelines": "Guías UI",
    "UX Strategy": "Estrategia UX",
    "UX/UI Design": "Diseño UX/UI",
    "Web Design": "Diseño Web",
    "Wireframe": "Wireframe",
  },
  pt: {
    "Art Direction": "Direção de Arte",
    "Automotive / Mobility": "Automotivo / Mobilidade",
    "B2B Website": "Site B2B",
    "Brand / Commercial": "Marca / Comercial",
    "Brand Identity": "Identidade de Marca",
    "Campaign Art Direction": "Direção de Arte de Campanha",
    "Conversion": "Conversão",
    "Creative Direction": "Direção Criativa",
    "Design System": "Sistema de Design",
    "Fashion / Beauty": "Moda / Beleza",
    "FMCG / Lifestyle": "FMCG / Lifestyle",
    "Graphic Design": "Design Gráfico",
    "Healthcare": "Saúde",
    "Motion / Storytelling": "Motion / Storytelling",
    "Print / Collateral": "Impressos / Materiais",
    "Technology": "Tecnologia",
    "UI Guidelines": "Diretrizes UI",
    "UX Strategy": "Estratégia UX",
    "UX/UI Design": "Design UX/UI",
    "Web Design": "Web Design",
    "Wireframe": "Wireframe",
  },
};

const CARD_DESCRIPTION_TEMPLATES: Record<LanguageCode, Record<string, string>> = {
  en: {},
  it: {
    brand: "{client}: identità e sistema visivo costruiti per rendere il brand più chiaro, riconoscibile e pronto per applicazioni reali.",
    ux: "{client}: esperienza digitale con gerarchia chiara, flussi leggibili e interfacce pensate per azione e fiducia.",
    web: "{client}: progetto web con struttura focalizzata, ritmo visivo e una narrazione pronta alla conversione.",
    campaign: "{client}: campagna creativa con idea memorabile, direzione visiva e asset adattabili ai diversi canali.",
    motion: "{client}: motion e storytelling per rendere il messaggio più chiaro, coinvolgente e facile da ricordare.",
    graphic: "{client}: design grafico esteso in materiali curati per stampa, packaging, editoriale o comunicazione.",
    default: "{client}: progetto di design con focus su strategia, chiarezza visiva e applicazione concreta.",
  },
  de: {
    brand: "{client}: Identität und visuelles System, entwickelt für eine klarere, erkennbare und anwendbare Marke.",
    ux: "{client}: digitale Erfahrung mit klarer Hierarchie, lesbaren Flows und Interfaces für Handlung und Vertrauen.",
    web: "{client}: Webprojekt mit fokussierter Struktur, visuellem Rhythmus und conversion-orientierter Seitenerzählung.",
    campaign: "{client}: kreative Kampagne mit einprägsamer Idee, visueller Richtung und adaptierbaren Assets.",
    motion: "{client}: Motion und Storytelling, um die Botschaft klarer, stärker und leichter erinnerbar zu machen.",
    graphic: "{client}: Grafikdesign für präzise ausgearbeitete Print-, Packaging-, Editorial- oder Kampagnenmaterialien.",
    default: "{client}: Designprojekt mit Fokus auf Strategie, visuelle Klarheit und konkrete Anwendung.",
  },
  es: {
    brand: "{client}: identidad y sistema visual creados para que la marca sea más clara, reconocible y aplicable.",
    ux: "{client}: experiencia digital con jerarquía clara, flujos legibles e interfaces pensadas para acción y confianza.",
    web: "{client}: proyecto web con estructura enfocada, ritmo visual y narrativa orientada a conversión.",
    campaign: "{client}: campaña creativa con una idea memorable, dirección visual y recursos adaptables a distintos canales.",
    motion: "{client}: motion y storytelling para hacer el mensaje más claro, atractivo y fácil de recordar.",
    graphic: "{client}: diseño gráfico aplicado a materiales pulidos para impresión, packaging, editorial o campaña.",
    default: "{client}: proyecto de diseño con foco en estrategia, claridad visual y aplicación real.",
  },
  pt: {
    brand: "{client}: identidade e sistema visual criados para tornar a marca mais clara, reconhecível e aplicável.",
    ux: "{client}: experiência digital com hierarquia clara, fluxos legíveis e interfaces pensadas para ação e confiança.",
    web: "{client}: projeto web com estrutura focada, ritmo visual e narrativa orientada à conversão.",
    campaign: "{client}: campanha criativa com ideia memorável, direção visual e assets adaptáveis a diferentes canais.",
    motion: "{client}: motion e storytelling para tornar a mensagem mais clara, envolvente e fácil de lembrar.",
    graphic: "{client}: design gráfico aplicado a materiais refinados para impressão, embalagem, editorial ou campanha.",
    default: "{client}: projeto de design com foco em estratégia, clareza visual e aplicação concreta.",
  },
};

function getProjectClientName(project: Project) {
  return project.client?.trim() || project.title;
}

function getProjectDescriptionType(tags: string[]) {
  const tagText = tags.join(" ").toLowerCase();

  if (/brand|identity|logo|design system|guidelines/.test(tagText)) return "brand";
  if (/ux|ui|interface|app|product/.test(tagText)) return "ux";
  if (/web|landing|site|digital|wireframe/.test(tagText)) return "web";
  if (/campaign|advert|art direction|creative direction/.test(tagText)) return "campaign";
  if (/motion|storytelling|video|film/.test(tagText)) return "motion";
  if (/graphic|print|packaging|collateral|brochure|catalog/.test(tagText)) return "graphic";

  return "default";
}

function getLocalizedProjectDescription(project: Project, tags: string[], language: LanguageCode, fallbackText: string) {
  if (language === "en") return project.description || fallbackText;

  const templates = CARD_DESCRIPTION_TEMPLATES[language];
  const type = getProjectDescriptionType(tags);
  const template = templates[type] || templates.default;

  return template.replace("{client}", getProjectClientName(project));
}

function getLocalizedTag(tag: string, language: LanguageCode) {
  if (language === "en") return tag;

  return TAG_TRANSLATIONS[language][tag] || tag;
}

function ProjectTitlePreview({ project }: { project: Project }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-white px-6 py-8 text-center">
      <div className="max-w-[88%] border border-black bg-white px-5 py-5 shadow-sm">
        <p className="text-xl font-semibold uppercase leading-tight tracking-[0.08em] text-black sm:text-2xl">
          {project.title}
        </p>
      </div>
    </div>
  );
}

const WORK_FRAME_RATIO = 4 / 3;

/* Shows the whole image in the 4:3 frame. When the image has another ratio, the empty bands
   repeat the image's own outermost pixels (its edge stretched outward), so they blend into it
   instead of showing grey. Works on any image host: it needs only the image's size, no pixels. */
function WorkPreviewImage({ src, className }: { src: string; className: string }) {
  const [ratio, setRatio] = useState<number | null>(null);
  const diff = ratio ? ratio / WORK_FRAME_RATIO : 1;
  const wide = diff > 1.01;
  const tall = diff < 0.99;
  // Share of the frame each band covers, plus a hair of overlap so no seam shows
  const band = wide ? (1 - 1 / diff) / 2 : tall ? (1 - diff) / 2 : 0;
  const bandSize = `calc(${(band * 100).toFixed(3)}% + 1px)`;
  const bg = `url("${src.replace(/"/g, "%22")}")`;
  const bandStyle = (edge: "top" | "bottom" | "left" | "right"): React.CSSProperties => ({
    position: "absolute",
    [edge]: 0,
    ...(wide ? { left: 0, right: 0, height: bandSize } : { top: 0, bottom: 0, width: bandSize }),
    backgroundImage: bg,
    backgroundRepeat: "no-repeat",
    backgroundSize: wide ? "100% 20000%" : "20000% 100%",
    backgroundPosition: edge,
  });
  return (
    <>
      {(wide || tall) &&
        (wide ? (["top", "bottom"] as const) : (["left", "right"] as const)).map((edge) => (
          <span key={edge} aria-hidden="true" className="idy-edge" style={bandStyle(edge)} />
        ))}
      <ImageWithFallback
        src={src}
        alt=""
        className={`relative ${className}`}
        loading="lazy"
        decoding="async"
        onLoad={(event) => {
          const img = event.currentTarget;
          if (img.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight);
        }}
      />
    </>
  );
}

function WorkMockupPreview({ project, mockups }: WorkMockupPreviewProps) {
  const [failedScreens, setFailedScreens] = useState<Set<string>>(() => new Set());
  const allScreensFailed = mockups.length > 0 && failedScreens.size >= mockups.length;

  if (allScreensFailed) {
    return <ProjectTitlePreview project={project} />;
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-white px-4 py-5">
      <div className="flex h-full items-end justify-center gap-2 sm:gap-3">
        {mockups.map((mockup, mockupIndex) => {
          const mockupKey = mockup.id || mockup.imageUrl || `${project.id}-${mockupIndex}`;

          return (
            <IPhoneMockup
              key={mockupKey}
              screenImage={mockup.imageUrl}
              alt={mockup.title || `${project.title} screen ${mockupIndex + 1}`}
              fallbackLabel={mockup.title || project.title}
              onScreenError={() => {
                setFailedScreens((current) => {
                  if (current.has(mockupKey)) return current;
                  const next = new Set(current);
                  next.add(mockupKey);
                  return next;
                });
              }}
              className="h-[237px] w-[116px] transition-transform duration-[600ms] ease-out group-hover:-translate-y-1"
              frameClassName="origin-top-left scale-[0.32]"
            />
          );
        })}
      </div>
    </div>
  );
}

function getWorkCardLayout(project: Project) {
  switch (project.gridSize) {
    case "large":
      return "md:col-span-7";
    case "small":
      return "md:col-span-4";
    case "medium":
    default:
      return "md:col-span-5";
  }
}

function getWorkMediaLayout(project: Project) {
  return "aspect-video";
}

// Works grid previews are never cropped: the whole image fits the 4:3 frame
function getWorkImageClassName(_imageFit?: string) {
  return "h-full w-full object-contain object-center";
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(date);
}

function sameDay(first: Date, second: Date) {
  return first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate();
}

function formatBookingDay(date: Date) {
  return new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric" }).format(date);
}

function formatBookingDate(date: Date) {
  return new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(date);
}

function isAvailableBookingDay(date: Date, today: Date) {
  const day = date.getDay();
  if (day === 0 || day === 6) return false;
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (date < startOfToday) return false;
  return [2, 3, 4, 5].includes(day);
}

function buildMonthDays(monthDate: Date) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const mondayOffset = (firstDay + 6) % 7;
  const cells: Array<Date | null> = Array.from({ length: mondayOffset }, () => null);

  for (let day = 1; day <= totalDays; day += 1) {
    cells.push(new Date(year, month, day));
  }

  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const BOOKING_TIME_SLOTS = [
  "12:00pm",
  "12:30pm",
  "1:00pm",
  "1:30pm",
  "2:00pm",
  "2:30pm",
  "3:00pm",
  "3:30pm",
  "4:00pm",
  "4:30pm",
];

function BookingPanel({ titleId }: { titleId?: string }) {
  const today = useMemo(() => new Date(), []);
  const initialMonth = useMemo(() => new Date(today.getFullYear(), today.getMonth(), 1), [today]);
  const firstAvailableDate = useMemo(() => {
    for (let offset = 0; offset < 45; offset += 1) {
      const candidate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
      if (isAvailableBookingDay(candidate, today)) return candidate;
    }
    return today;
  }, [today]);
  const [calendarMonth, setCalendarMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState(firstAvailableDate);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [use24Hour, setUse24Hour] = useState(true);
  const monthDays = useMemo(() => buildMonthDays(calendarMonth), [calendarMonth]);
  const canGoBack = calendarMonth > initialMonth;

  const showTime = (time: string) => {
    if (!use24Hour) return time;
    const [hourText, minuteText] = time.replace(/[ap]m/, "").split(":");
    const hour = Number(hourText);
    const hour24 = time.endsWith("pm") && hour !== 12 ? hour + 12 : hour;
    return `${String(hour24).padStart(2, "0")}:${minuteText}`;
  };

  const requestHref = selectedTime
    ? `mailto:itamardesign@gmail.com?subject=${encodeURIComponent(
        `Virtual coffee request - ${formatBookingDay(selectedDate)} at ${showTime(selectedTime)}`,
      )}&body=${encodeURIComponent(
        `Hi Itamar,\n\nI would like to book a 30-minute virtual coffee.\n\nPreferred time: ${formatBookingDate(selectedDate)} at ${showTime(selectedTime)} (Europe/Berlin)\nMeeting: Google Meet\n\nName:\nEmail:\nWhat I'd like to talk about:\n`,
      )}`
    : undefined;

  const moveMonth = (direction: number) => {
    setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
  };

  return (
    <div className="idy grid bg-white lg:grid-cols-[0.8fr_1.4fr_0.8fr]">
      <aside className="border-b border-dotted border-[var(--idy-mid)] p-6 sm:p-8 lg:border-b-0 lg:border-r">
        <p className="mb-2 text-[13px] text-[var(--idy-mid)]">Itamar-David Yannay</p>
        <h2 id={titleId} className="mb-4 text-[28px] font-bold leading-[1.05] tracking-[-0.01em]">
          Book a virtual coffee
        </h2>
        <p className="mb-8 max-w-sm text-[15px] leading-6">
          A short call about branding, design systems, UX, or a project you have in mind.
        </p>
        <dl className="grid grid-cols-[5.5rem_1fr] gap-y-2 text-[13px]">
          <dt className="text-[var(--idy-mid)]">Length</dt><dd>30 minutes</dd>
          <dt className="text-[var(--idy-mid)]">Where</dt><dd>Google Meet</dd>
          <dt className="text-[var(--idy-mid)]">Time zone</dt><dd>Europe/Berlin</dd>
          <dt className="text-[var(--idy-mid)]">Days</dt><dd>Tuesday to Friday</dd>
        </dl>
      </aside>

      <div className="border-b border-dotted border-[var(--idy-mid)] p-6 sm:p-8 lg:border-b-0 lg:border-r">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-[17px] font-bold">{monthLabel(calendarMonth)}</h3>
          <div className="flex gap-1">
            <button type="button" onClick={() => moveMonth(-1)} disabled={!canGoBack} className="flex h-10 w-10 items-center justify-center hover:bg-[var(--idy-band)] disabled:opacity-30" aria-label="Previous month">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => moveMonth(1)} className="flex h-10 w-10 items-center justify-center hover:bg-[var(--idy-band)]" aria-label="Next month">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="mb-2 grid grid-cols-7 text-center text-[12px] text-[var(--idy-mid)]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day}>{day}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {monthDays.map((date, index) => {
            const available = date ? isAvailableBookingDay(date, today) : false;
            const selected = date ? sameDay(date, selectedDate) : false;
            return (
              <button
                key={date ? date.toISOString() : `empty-${index}`}
                type="button"
                disabled={!available}
                onClick={() => { if (date) { setSelectedDate(date); setSelectedTime(null); } }}
                className={`aspect-square text-[15px] transition-colors ${
                  selected
                    ? "bg-[var(--idy-ink)] font-bold text-white"
                    : available
                      ? "font-bold hover:bg-[var(--idy-band)]"
                      : "text-[#c9c8c8]"
                }`}
                aria-label={date ? formatBookingDate(date) : "Empty day"}
                aria-pressed={selected}
              >
                {date?.getDate() || ""}
              </button>
            );
          })}
        </div>
      </div>

      <aside className="flex flex-col p-6 sm:p-8">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="text-[17px] font-bold">{formatBookingDay(selectedDate)}</h3>
          <div className="flex gap-3 text-[13px]">
            <button type="button" onClick={() => setUse24Hour(true)} className={use24Hour ? "font-bold underline underline-offset-4" : "text-[var(--idy-mid)]"}>24h</button>
            <button type="button" onClick={() => setUse24Hour(false)} className={!use24Hour ? "font-bold underline underline-offset-4" : "text-[var(--idy-mid)]"}>12h</button>
          </div>
        </div>
        <div className="max-h-[320px] overflow-y-auto border-t border-dotted border-[var(--idy-mid)]">
          {BOOKING_TIME_SLOTS.map((time) => (
            <button
              key={time}
              type="button"
              onClick={() => setSelectedTime(time)}
              aria-pressed={selectedTime === time}
              className={`block w-full border-b border-dotted border-[var(--idy-mid)] px-3 py-3 text-left text-[15px] transition-colors ${
                selectedTime === time ? "bg-[var(--idy-ink)] font-bold text-white" : "hover:bg-[var(--idy-band)]"
              }`}
            >
              {showTime(time)}
            </button>
          ))}
        </div>
        <div className="mt-6 text-[13px] leading-5">
          {selectedTime && requestHref ? (
            <>
              <a href={requestHref} className="idy-link text-[15px] font-bold">
                Request {formatBookingDay(selectedDate)}, {showTime(selectedTime)}
              </a>
              <p className="mt-3 text-[var(--idy-mid)]">
                Opens your email with the details filled in. Or write to itamardesign@gmail.com.
              </p>
            </>
          ) : (
            <p className="text-[var(--idy-mid)]">Pick a time to send a request.</p>
          )}
        </div>
      </aside>
    </div>
  );
}

export function CoffeeBookingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[92svh] w-[calc(100vw-1.5rem)] max-w-[1080px] gap-0 overflow-y-auto rounded-none border-0 p-0 sm:max-w-[1080px]"
      >
        <DialogTitle className="sr-only">Book a virtual coffee</DialogTitle>
        <BookingPanel />
      </DialogContent>
    </Dialog>
  );
}

export function CoffeeBookingPage({ onBack }: { onBack: () => void }) {
  return (
    <main className="idy min-h-screen bg-white px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-[1080px]">
        <button type="button" onClick={onBack} className="idy-link mb-10 text-[15px]">
          Back to portfolio
        </button>
        <div className="border border-dotted border-[var(--idy-mid)]">
          <BookingPanel />
        </div>
      </div>
    </main>
  );
}

export function ContactPage({
  onBack,
  onBookCoffeeClick,
}: {
  onBack: () => void;
  onBookCoffeeClick: () => void;
}) {
  const [contactForm, setContactForm] = useState({ name: "", email: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");

  const handleContactSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus("idle");

    try {
      const subject = encodeURIComponent(`Message from ${contactForm.name}`);
      const body = encodeURIComponent(
        `Name: ${contactForm.name}\nEmail: ${contactForm.email}\n\nMessage:\n${contactForm.message}`,
      );
      window.location.href = `mailto:itamardesign@gmail.com?subject=${subject}&body=${body}`;
      setSubmitStatus("success");
    } catch (error) {
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-8 text-black sm:px-8 sm:py-12 lg:px-12">
      <button
        type="button"
        onClick={onBack}
        className="mb-10 rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
      >
        Back to portfolio
      </button>

      <section className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <h1
            className="mb-6"
            style={{
              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', system-ui, sans-serif",
              fontSize: "clamp(52px, 10vw, 112px)",
              lineHeight: 0.92,
              fontWeight: 500,
              letterSpacing: 0,
            }}
          >
            Contact me
          </h1>
          <p className="max-w-md text-lg leading-7 text-gray-600">
            Send me a message, or book a short virtual coffee meeting if you want to talk through a project.
          </p>
        </div>

        <form onSubmit={handleContactSubmit} className="bg-white p-5 shadow-sm sm:p-8">
          <div className="space-y-6">
            <div>
              <label htmlFor="contact-name" className="mb-2 block text-sm font-medium">Name</label>
              <input
                type="text"
                id="contact-name"
                value={contactForm.name}
                onChange={(event) => setContactForm({ ...contactForm, name: event.target.value })}
                className="w-full border border-black px-4 py-3 focus:outline-none focus:ring-0"
                required
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-2 block text-sm font-medium">Email</label>
              <input
                type="email"
                id="contact-email"
                value={contactForm.email}
                onChange={(event) => setContactForm({ ...contactForm, email: event.target.value })}
                className="w-full border border-black px-4 py-3 focus:outline-none focus:ring-0"
                required
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="mb-2 block text-sm font-medium">Message</label>
              <textarea
                id="contact-message"
                value={contactForm.message}
                onChange={(event) => setContactForm({ ...contactForm, message: event.target.value })}
                className="h-40 w-full resize-none border border-black px-4 py-3 focus:outline-none focus:ring-0"
                required
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="submit"
                className="rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Sending..." : "Send Message"}
              </button>
              <button
                type="button"
                onClick={onBookCoffeeClick}
                className="rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
              >
                Book a coffee meeting
              </button>
            </div>

            {submitStatus === "success" && (
              <p className="text-sm text-gray-600">Your email app should open with this message ready to send.</p>
            )}
            {submitStatus === "error" && (
              <p className="text-sm text-red-600">Something went wrong. Please email itamardesign@gmail.com directly.</p>
            )}
          </div>
        </form>
      </section>
    </main>
  );
}

export function PortfolioPage({
  projects,
  projectsLoading = false,
  pageSettings,
  onAdminClick,
  onProjectClick,
  onCVClick,
  onContactClick,
  onBookCoffeeClick,
  restoreScrollY = null,
}: PortfolioPageProps) {
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>(DEFAULT_LANGUAGE);
  const adminLongPressTimer = useRef<number | null>(null);
  const hasOptimizedHero =
    pageSettings.heroBackgroundImage?.includes("1776889178123-me.jpg") ?? false;
  // Plain text links on the photo: no pills (NOTES.md 2026-12-01)
  const heroActionClass =
    "inline-flex min-h-11 items-center border-b border-white/80 pb-0.5 text-[15px] font-medium leading-none text-white transition-opacity duration-300 hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-[17px]";
  const heroActionIconClass = "hidden";
  const ctaText = CTA_TRANSLATIONS[selectedLanguage];

  // Works filter by topic, kept in the address (?topic=branding) so a filtered list can be shared
  const [activeTopic, setActiveTopic] = useState<WorkTopicId | "all">(() => {
    if (typeof window === "undefined") return "all";
    const fromUrl = new URLSearchParams(window.location.search).get("topic");
    return WORK_TOPICS.some((topic) => topic.id === fromUrl) ? (fromUrl as WorkTopicId) : "all";
  });
  const topicsByProject = useMemo(
    () => new Map(projects.map((project) => [project.id, projectTopics(project)] as const)),
    [projects],
  );
  const topicCounts = useMemo(() => {
    const counts = new Map<string, number>();
    topicsByProject.forEach((topics) => topics.forEach((topic) => counts.set(topic, (counts.get(topic) || 0) + 1)));
    return counts;
  }, [topicsByProject]);
  const visibleProjects = useMemo(
    () => (activeTopic === "all" ? projects : projects.filter((project) => topicsByProject.get(project.id)?.includes(activeTopic))),
    [activeTopic, projects, topicsByProject],
  );
  const chooseTopic = (topic: WorkTopicId | "all") => {
    setActiveTopic(topic);
    const url = new URL(window.location.href);
    if (topic === "all") url.searchParams.delete("topic");
    else url.searchParams.set("topic", topic);
    url.hash = "works";
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    const works = document.getElementById("works");
    if (works && works.getBoundingClientRect().top < 0) works.scrollIntoView({ block: "start" });
  };
  const quoteText =
    selectedLanguage === "en"
      ? pageSettings.heroQuote.replace(/\s+Specialization/i, "\n\nSpecialization")
      : ctaText.quote;
  const heroStats = pageSettings.heroStats?.length ? pageSettings.heroStats : DEFAULT_HERO_STATS;

  useEffect(() => {
    const handleAdminShortcut = (event: KeyboardEvent) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      if (isTyping) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
        event.preventDefault();
        onAdminClick();
      }
    };

    window.addEventListener("keydown", handleAdminShortcut);
    return () => window.removeEventListener("keydown", handleAdminShortcut);
  }, [onAdminClick]);

  const clearAdminLongPress = () => {
    if (adminLongPressTimer.current === null) return;
    window.clearTimeout(adminLongPressTimer.current);
    adminLongPressTimer.current = null;
  };

  const startAdminLongPress = () => {
    clearAdminLongPress();
    adminLongPressTimer.current = window.setTimeout(() => {
      adminLongPressTimer.current = null;
      onAdminClick();
    }, 1100);
  };

  // Back from a project: return to the same spot in the list
  useEffect(() => {
    if (restoreScrollY === null) return;
    const frame = window.requestAnimationFrame(() =>
      window.scrollTo({ top: restoreScrollY, behavior: "instant" as ScrollBehavior }),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [restoreScrollY]);

  useEffect(() => {
    if (window.location.hash !== "#works") return;

    const scrollTimer = window.setTimeout(() => {
      document.getElementById("works")?.scrollIntoView({ block: "start" });
    }, 250);

    return () => window.clearTimeout(scrollTimer);
  }, [projects.length]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');

    // Simulate form submission - in production, you'd send this to an API
    try {
      // For now, we'll just create a mailto link with the form data
      const subject = encodeURIComponent(`Message from ${contactForm.name}`);
      const body = encodeURIComponent(
        `Name: ${contactForm.name}\nEmail: ${contactForm.email}\n\nMessage:\n${contactForm.message}`
      );
      window.location.href = `mailto:itamardesign@gmail.com?subject=${subject}&body=${body}`;
      
      setSubmitStatus('success');
      setTimeout(() => {
        setShowContactModal(false);
        setContactForm({ name: '', email: '', message: '' });
        setSubmitStatus('idle');
      }, 2000);
    } catch (error) {
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getImageClassName = (imageFit?: string) => {
    const baseClasses = "w-full h-full";
    switch (imageFit) {
      case "contain":
        return `${baseClasses} object-contain`;
      case "cover-top":
        return `${baseClasses} object-cover object-top`;
      case "cover-center":
        return `${baseClasses} object-cover object-center`;
      case "cover-bottom":
        return `${baseClasses} object-cover object-bottom`;
      default:
        return `${baseClasses} object-cover`;
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: pageSettings.backgroundColor, color: pageSettings.textColor }}>
      {/* Intro Section */}
      <section 
        className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12 sm:px-6 sm:py-20"
        style={{
          backgroundColor: pageSettings.heroBackgroundImage ? 'transparent' : '#1a1a1a'
        }}
      >
        {pageSettings.heroBackgroundImage && (
          hasOptimizedHero ? (
            <picture className="absolute inset-0">
              <source
                media="(min-width: 1440px)"
                type="image/webp"
                srcSet="/hero-1776889178123-2790.webp"
              />
              <source
                type="image/webp"
                srcSet="/hero-1776889178123-1280.webp 1280w, /hero-1776889178123-1920.webp 1920w"
                sizes="100vw"
              />
              <img
                src="/hero-1776889178123-1280.webp"
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            </picture>
          ) : (
            <img
              src={pageSettings.heroBackgroundImage}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )
        )}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2 }}
          className="relative z-10 w-full max-w-7xl"
        >
          <div className="mb-7 sm:mb-16">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
            >
              <h1 className="mb-4 text-5xl md:text-7xl lg:text-8xl">
                <span
                  className="block select-none font-bold text-white"
                  onPointerDown={startAdminLongPress}
                  onPointerLeave={clearAdminLongPress}
                  onPointerCancel={clearAdminLongPress}
                  onPointerUp={clearAdminLongPress}
                  style={{ 
                    // SF Pro keeps the round full stop of the "Italus." wordmark (Helvetica's is square)
                    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', Inter, 'Helvetica Neue', Arial, sans-serif",
                    fontSize: 'clamp(80px, 20vw, ' + pageSettings.heroTitleFontSize + ')',
                    letterSpacing: '-0.035em',
                  }}
                >
                  Italus.
                </span>
              </h1>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="max-w-3xl"
          >
            <div className="idy flex max-w-[30rem] flex-wrap items-center gap-x-7 gap-y-2 sm:max-w-none sm:gap-x-9">
              <a
                href="#works"
                className={heroActionClass}
              >
                <span className={heroActionIconClass}>→</span>
                <span>{ctaText.works}</span>
              </a>

              <a
                href="https://www.linkedin.com/in/itamardavidyannay/"
                target="_blank"
                rel="noopener noreferrer"
                className={heroActionClass}
              >
                <span className={heroActionIconClass}>→</span>
                <span>{ctaText.linkedIn}</span>
              </a>

              <button
                onClick={onContactClick || (() => setShowContactModal(true))}
                className={heroActionClass}
              >
                <span className={heroActionIconClass}>→</span>
                <span>{ctaText.contact}</span>
              </button>

              <button
                type="button"
                onClick={onBookCoffeeClick}
                className={heroActionClass}
              >
                <span className={heroActionIconClass}>→</span>
                <span>{ctaText.bookCoffee}</span>
              </button>

              {pageSettings.cvUrl ? (
                <a
                  href={pageSettings.cvUrl}
                  download="Itamar-Yannai-CV.pdf"
                  className={heroActionClass}
                >
                  <span className={heroActionIconClass}>→</span>
                  <span>{ctaText.downloadCv}</span>
                </a>
              ) : (
                <button
                  onClick={onCVClick}
                  className={heroActionClass}
                >
                  <span className={heroActionIconClass}>→</span>
                  <span>{ctaText.myCv}</span>
                </button>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Select language"
                  className="inline-flex h-11 w-11 items-center justify-center text-white transition-opacity duration-300 hover:opacity-70 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Globe2 size={18} strokeWidth={1.9} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40 border-white/20 bg-white/95 text-black shadow-xl backdrop-blur">
                  {LANGUAGE_NAV_ITEMS.map((language) => {
                    const isActive = language.code === selectedLanguage;

                    return (
                      <DropdownMenuItem
                        key={language.code}
                        onSelect={() => setSelectedLanguage(language.code)}
                        className="flex cursor-pointer items-center justify-between gap-3 text-sm"
                      >
                        <span>{language.label}</span>
                        {isActive && <Check size={14} />}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>

            </div>
          </motion.div>
        </motion.div>
      </section>

      <BrandsSection />

      {/* Quote Section */}
      <section className="idy bg-[var(--idy-band)] px-5 py-16 sm:px-8 sm:py-24 lg:px-6">
        {/* On desktop the quote lines up with the stem of the "I" in the hero's "Italus." title:
            same centred max-w-7xl column and side padding as the hero, plus the I's side bearing
            (about 0.06em of the title's clamp(80px, 20vw, 204px) size). */}
        <div className="lg:mx-auto lg:max-w-7xl lg:pl-[calc(clamp(80px,20vw,204px)*0.06)]">
          <motion.blockquote
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="m-0 text-left"
          >
            <p
              className="mb-6 sm:mb-8 leading-relaxed whitespace-pre-wrap"
              style={{
                fontFamily: "'DM Serif Display', Georgia, serif",
                // Measure set in em so the line length follows the quote's own size
                maxWidth: '26em',
                textWrap: 'pretty',
                fontSize: 'clamp(24px, 3.5vw, 38px)',
                fontWeight: 400,
                letterSpacing: '-0.01em',
                lineHeight: 1.2,
              }}
            >
              {quoteText}
            </p>
            <cite
              className="block not-italic text-gray-400"
              style={{
                fontFamily: "var(--idy-font)",
                fontSize: 'clamp(12px, 1.75vw, 19px)',
                fontWeight: 400,
                letterSpacing: '-0.01em',
                lineHeight: 1.25,
              }}
            >
              – Robert A. Heinlein –
            </cite>
          </motion.blockquote>
        </div>
      </section>

      {/* Work Section */}
      <section id="works" className="idy scroll-mt-0 bg-white">
        <div className="idy-cols px-5 pb-10 pt-20 sm:px-8 sm:pb-14 sm:pt-28 lg:px-12">
          <p className="idy-label md:pt-4">
            {projectsLoading
              ? ctaText.loadingProjects
              : `${visibleProjects.length} ${visibleProjects.length === 1 ? ctaText.projectSingular : ctaText.projectPlural}`}
          </p>
          <h2
            className="font-bold"
            style={{ fontSize: "clamp(64px, 12vw, 168px)", lineHeight: 0.88, letterSpacing: "-0.035em" }}
          >
            Works
          </h2>
        </div>

        {!projectsLoading && projects.length > 0 && (
          <nav
            aria-label="Filter works by topic"
            className="sticky top-0 z-20 mb-8 border-y border-dotted border-[var(--idy-mid)] bg-white"
          >
            <div className="idy-cols items-center px-5 sm:px-8 lg:px-12">
              <span className="idy-label hidden md:block">Show</span>
              <div className="-mx-1 flex gap-x-6 overflow-x-auto py-3 text-[15px] [scrollbar-width:none] sm:gap-x-8">
                {[{ id: "all" as const, label: "All", count: projects.length }, ...WORK_TOPICS.map((topic) => ({ id: topic.id, label: topic.label, count: topicCounts.get(topic.id) || 0 }))]
                  .filter((topic) => topic.count > 0)
                  .map((topic) => {
                    const active = activeTopic === topic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => chooseTopic(topic.id)}
                        aria-pressed={active}
                        className={`shrink-0 px-1 py-1 transition-colors ${
                          active
                            ? "font-bold text-[var(--idy-ink)] underline decoration-1 underline-offset-[6px]"
                            : "text-[var(--idy-mid)] hover:text-[var(--idy-ink)]"
                        }`}
                      >
                        {topic.label} <span className="text-[13px] font-normal text-[var(--idy-mid)]">{topic.count}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          </nav>
        )}

        {projectsLoading ? (
          <p className="px-5 pb-24 text-[15px] text-[var(--idy-mid)] sm:px-8 lg:px-12">{ctaText.loadingProjects}</p>
        ) : projects.length === 0 ? (
          <p className="px-5 pb-24 text-[15px] text-[var(--idy-mid)] sm:px-8 lg:px-12">{ctaText.noProjects}</p>
        ) : (
          <>
            <ol className="m-0 grid list-none grid-cols-1 gap-x-6 gap-y-12 px-5 pb-20 sm:grid-cols-2 sm:px-8 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-16 lg:px-12">
              {visibleProjects.filter(hasProjectMedia).map((project) => {
                const tags = projectTags(project).slice(0, 2).map((tag) => getLocalizedTag(tag, selectedLanguage));
                const mockups = project.mockups?.slice(0, 3) ?? [];
                const title = projectTitle(project);
                const client = displayTitle(project.client || "");
                return (
                  <li key={project.id}>
                    <a
                      href={projectPath(project)}
                      onClick={(event) => {
                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                        event.preventDefault();
                        onProjectClick?.(project);
                      }}
                      className="idy-work group block text-[var(--idy-ink)] no-underline outline-none"
                      aria-label={`${title}${client && client !== title ? `, ${client}` : ""}`}
                    >
                      <div className="idy-frame idy-reveal aspect-[4/3] w-full">
                        {mockups.length > 0 ? (
                          <div className="idy-zoom h-full w-full bg-[var(--idy-band)]">
                            <WorkMockupPreview project={project} mockups={mockups} />
                          </div>
                        ) : project.previewVideoUrl ? (
                          <video
                            src={project.previewVideoUrl}
                            poster={project.images?.[0]?.url}
                            autoPlay
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            aria-hidden="true"
                            className={getWorkImageClassName(project.imageFit)}
                          />
                        ) : project.previewImageUrl ? (
                          <ImageWithFallback
                            src={project.previewImageUrl}
                            alt=""
                            className="h-full w-full object-cover object-center"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <WorkPreviewImage
                            src={project.images[0].url}
                            className={getWorkImageClassName(project.imageFit)}
                          />
                        )}
                      </div>
                      <div className="pt-4">
                        <h3
                          className="font-bold transition-opacity duration-300 group-hover:opacity-60"
                          style={{ fontSize: "clamp(18px, 1.5vw, 22px)", lineHeight: 1.2, letterSpacing: "-0.01em", textWrap: "balance" }}
                        >
                          {title}
                        </h3>
                        <p className="mt-1 text-[13px] leading-5 text-[var(--idy-mid)]">
                          {[client && client !== title ? client : "", tags.join(" / ")].filter(Boolean).join(", ")}
                        </p>
                      </div>
                    </a>
                  </li>
                );
              })}
            </ol>

            {visibleProjects.some((project) => !hasProjectMedia(project)) && (
              <div className="idy-cols px-5 pb-24 sm:px-8 lg:px-12">
                <p className="idy-label pt-3">More work</p>
                <ul className="m-0 list-none border-t border-dotted border-[var(--idy-mid)] p-0">
                  {visibleProjects.filter((project) => !hasProjectMedia(project)).map((project) => (
                    <li key={project.id} className="border-b border-dotted border-[var(--idy-mid)]">
                      <a
                        href={projectPath(project)}
                        onClick={(event) => {
                          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                          event.preventDefault();
                          onProjectClick?.(project);
                        }}
                        className="idy-work flex flex-wrap items-baseline justify-between gap-x-6 py-3 text-[15px] hover:opacity-60"
                      >
                        <span className="font-bold">{projectTitle(project)}</span>
                        <span className="text-[13px] text-[var(--idy-mid)]">{displayTitle(project.client || "")}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      {/* Contact Modal */}
      <AnimatePresence>
        {showContactModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowContactModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-2xl border border-black"
            >
              <div className="flex items-center justify-between p-6 border-b border-black">
                <h2 className="text-2xl">I promise, I will get back to you.</h2>
                <button
                  onClick={() => setShowContactModal(false)}
                  className="text-2xl hover:text-gray-600 transition-colors leading-none"
                >
                  ×
                </button>
              </div>
              <div className="p-6">
                <form onSubmit={handleContactSubmit} className="space-y-6">
                  <div>
                    <label htmlFor="name" className="block text-sm mb-2">Name</label>
                    <input
                      type="text"
                      id="name"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className="w-full px-4 py-3 border border-black focus:outline-none focus:ring-0"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm mb-2">Email</label>
                    <input
                      type="email"
                      id="email"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="w-full px-4 py-3 border border-black focus:outline-none focus:ring-0"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="message" className="block text-sm mb-2">Message</label>
                    <textarea
                      id="message"
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="w-full px-4 py-3 border border-black focus:outline-none focus:ring-0 resize-none"
                      rows={6}
                      required
                    />
                  </div>
                  <div className="flex flex-wrap gap-3 sm:gap-4">
                    <button
                      type="submit"
                      className="liquid-glass-button liquid-glass-button-dark min-w-[8.5rem] rounded-full transition-all duration-300 disabled:opacity-50"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Sending...' : 'Send Message'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowContactModal(false)}
                      className="liquid-glass-button liquid-glass-button-dark min-w-[7rem] rounded-full transition-all duration-300"
                    >
                      Cancel
                    </button>
                  </div>
                  {submitStatus === 'success' && (
                    <div className="text-sm text-center">Message sent successfully!</div>
                  )}
                  {submitStatus === 'error' && (
                    <div className="text-sm text-center text-gray-600">Failed to send message. Please try again.</div>
                  )}
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="px-4 sm:px-6 py-8 sm:py-12 border-t border-gray-200">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs sm:text-sm text-gray-500" style={{ fontFamily: "'SF Pro Text', -apple-system, BlinkMacSystemFont, sans-serif" }}>{pageSettings.footerLocation}</p>
        </div>
      </footer>

    </div>
  );
}

export default PortfolioPage;
