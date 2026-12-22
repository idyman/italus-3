import { useState, useEffect, lazy, Suspense, startTransition, useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";
import { useProjects, useDeletedProjectIds, usePageSettings, useCVData } from "../hooks/useFirebaseData";
import { CoffeeBookingDialog, CoffeeBookingPage, ContactPage, PortfolioPage } from "./components/PortfolioPage";
import { projectIdFromPath, projectPath } from "../lib/routes";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "../lib/firebase";
import { LEGACY_PORTFOLIO_PROJECTS } from "./legacyProjects";
import { newProjectsFromTumblr, withTumblrPost } from "../lib/tumblrProjects";
import { BeeCursor } from "./components/BeeCursor";

// Wraps each view in a motion container so route swaps cross-fade with a subtle slide.
const VIEW_TRANSITION = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.35, ease: [0.22, 0.61, 0.36, 1] as [number, number, number, number] },
};

// Lazy load admin and detail pages only (not the main portfolio page)
const ProjectDetailPage = lazy(() => import("./components/ProjectDetailPage").then(module => ({ default: module.ProjectDetailPage })));
const CVPage = lazy(() => import("./components/CVPage").then(module => ({ default: module.CVPage })));
const LoginPage = lazy(() => import("./components/LoginPage").then(module => ({ default: module.LoginPage })));
const AdminDashboard = lazy(() => import("./components/AdminDashboard").then(module => ({ default: module.AdminDashboard })));
const LightRailsExperience = lazy(() => import("./components/LightRailsExperience").then(module => ({ default: module.LightRailsExperience })));

// Fast loading fallback with minimal styles
function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="text-center">
        <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-black border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" role="status">
          <span className="!absolute !-m-px !h-px !w-px !overflow-hidden !whitespace-nowrap !border-0 !p-0 ![clip:rect(0,0,0,0)]">Loading...</span>
        </div>
      </div>
    </div>
  );
}

export interface ProjectImage {
  url: string;
  description: string;
}

export interface TypographyItem {
  fontFamily: string;
  sampleText: string;
  fontUrl?: string; // Optional Google Fonts URL or custom font URL
}

export interface MotionItem {
  url: string; // Video or GIF URL
  description: string;
  type: "video" | "gif";
}

export interface MockupItem {
  id: string;
  imageUrl: string; // The screen image to display on the phone
  title?: string; // Optional title/description
}

export interface CaseStudy {
  oneLineSummary?: string;
  client?: string;
  timeframe?: string;
  context?: string;
  challenge?: string;
  objectives?: string[]; // Numbered list
  strategyTitle?: string;
  strategyDescription?: string;
  whatWeDid?: {
    category: string; // e.g., "Campaign workstreams"
    items: string[]; // Bullet points
  }[];
  deliverables?: string;
  role?: string; // e.g., "Art Director and Brand, UX Lead"
  responsibilities?: string;
  resultsIntro?: string; // Intro paragraph for results
  resultsMetrics?: string[]; // Key metrics as bullet points
  resultsDetails?: {
    category: string; // e.g., "Growth in usage and distribution"
    items: string[]; // Metrics under this category
  }[];
  whatMadeItWork?: string[]; // Numbered list
  learnings?: string[]; // Numbered list
  whatToShow?: string[]; // Numbered list
  source?: string; // Footer citation
}

export interface Project {
  id: string;
  title: string;
  client?: string;
  description: string;
  images: ProjectImage[];
  tags: string[];
  link?: string;
  previewVideoUrl?: string;
  displayOrder?: number;
  gridSize?: "small" | "medium" | "large";
  imageFit?: "cover" | "contain" | "cover-top" | "cover-center" | "cover-bottom";
  colors?: string[];
  detailedText?: string;
  logos?: ProjectImage[]; // Optional logo section
  typography?: TypographyItem[]; // Optional typography section
  motion?: MotionItem[]; // Optional motion section
  mockups?: MockupItem[]; // Optional mockup section
  caseStudy?: CaseStudy; // Optional case study section
  brandGuideUrl?: string; // Brand guidelines published from Brandkit
  previewImageUrl?: string; // Works grid preview only (4:3, 1600 x 1200). Falls back to the first image.
  adminSaved?: boolean; // Saved in the admin at least once: its media is curated, never refilled. Read-only.
}

export interface CVPersonalInfo {
  email: string;
  mobile: string;
  nationality: string;
  dateOfBirth: string;
}

export interface CVPhilosophy {
  quote: string;
  author: string;
}

export interface CVEducation {
  id: string;
  institution: string;
  location: string;
  dates: string;
  degree: string;
  faculty: string;
}

export interface CVWorkExperience {
  id: string;
  company: string;
  location: string;
  dates: string;
  position: string;
  typeOfBusiness: string;
  responsibilities: string;
}

export interface CVOtherSkill {
  id: string;
  type: "school" | "course" | "organization";
  name: string;
  location: string;
  dates: string;
  title: string;
  description?: string;
}

export interface CVLanguagesAndSoftware {
  languages: string[];
  software: string[];
}

export interface CVAboutMe {
  paragraphs: string[];
}

export interface CVData {
  personalInfo: CVPersonalInfo;
  philosophy: CVPhilosophy;
  education: CVEducation[];
  workExperience: CVWorkExperience[];
  automotiveExperience: CVWorkExperience[];
  otherSkills: CVOtherSkill[];
  languagesAndSoftware: CVLanguagesAndSoftware;
  aboutMe: CVAboutMe;
}

export interface PageSettings {
  // Hero Section
  heroTitle: string;
  heroTitleFontSize: string;
  heroQuote: string;
  heroBackgroundImage?: string; // New: URL for hero background image
  heroStats?: HeroStat[];
  
  // Section Settings
  workSectionTitle: string;
  customSections?: CustomSection[]; // New: Dynamic sections
  
  // Footer
  footerLocation: string;
  
  // CV
  cvUrl?: string;
  
  // Colors
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  sectionBackgroundColor: string;
}

export interface HeroStat {
  value: string;
  label: string;
}

export interface CustomSection {
  id: string;
  title: string;
  description: string;
  order: number;
}

type View = "portfolio" | "login" | "admin" | "project-detail" | "cv" | "booking" | "contact" | "light-rails";
const GENERATED_PROJECTS_STORAGE_KEY = "generatedBrandProjects";
const getInitialView = (): View => {
  if (typeof window === "undefined") return "portfolio";
  if (window.location.pathname === "/light-rails") return "light-rails";
  if (projectIdFromPath(window.location.pathname)) return "project-detail";
  return "portfolio";
};

// Firebase copies of old Tumblr posts were saved without their pictures.
// Borrow images (and the preview video) from the archived post so no project shows up empty.
function legacyPostId(project: Pick<Project, "id" | "link">) {
  const fromId = project.id.match(/^legacy-(\d+)$/)?.[1];
  if (fromId) return fromId;
  return project.link?.match(/\/post\/(\d+)/)?.[1] ?? null;
}

const LEGACY_BY_POST_ID = new Map(
  LEGACY_PORTFOLIO_PROJECTS.map((project) => [legacyPostId(project), project] as const).filter(([id]) => id),
);

function withArchivedMedia(project: Project): Project {
  // Saved in the admin: what was saved is what shows, so removed images stay removed
  if (project.adminSaved) return project;
  return withTumblrPost(withLegacyMedia(project), legacyPostId(project));
}

function withLegacyMedia(project: Project): Project {
  const hasMedia = (project.images?.length ?? 0) > 0 || (project.mockups?.length ?? 0) > 0;
  if (hasMedia) return project;
  const postId = legacyPostId(project);
  const archived = postId ? LEGACY_BY_POST_ID.get(postId) : undefined;
  if (!archived) return project;
  return {
    ...project,
    images: archived.images || [],
    previewVideoUrl: project.previewVideoUrl || archived.previewVideoUrl,
    imageFit: project.imageFit || archived.imageFit,
  };
}

// Initial demo projects with Unsplash images
const DEMO_PROJECTS: Project[] = [
  {
    id: "1",
    title: "mono characters",
    description: "A collection of hand-crafted 3D characters exploring the intersection of minimalism and personality.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1657757996603-acec063f1d9b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaW5pbWFsJTIwZGVzaWduJTIwd29ya3NwYWNlfGVufDF8fHx8MTc2NzczODIwMXww&ixlib=rb-4.1.0&q=80&w=1080",
        description: "A 3D character with a minimalist design.",
      },
    ],
    tags: ["3D", "Character Design", "Minimalism"],
    gridSize: "large",
  },
  {
    id: "2",
    title: "experiments",
    description: "Visual explorations mixing analog and digital media to develop novel expressions.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1634986666676-ec8fd927c23d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkaWdpdGFsJTIwYXJ0fGVufDF8fHx8MTc2Nzc2NTY2NXww&ixlib=rb-4.1.0&q=80&w=1080",
        description: "A digital art piece.",
      },
    ],
    tags: ["Art", "Digital", "Experimental"],
    gridSize: "medium",
  },
  {
    id: "3",
    title: "google lens",
    description: "Visual search experiences that connect the physical and digital worlds seamlessly.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1717323454555-f053c31ff4b4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBpbnRlcmZhY2UlMjBkZXNpZ258ZW58MXx8fHwxNzY3NjkzNjE1fDA&ixlib=rb-4.1.0&q=80&w=1080",
        description: "A product design for Google Lens.",
      },
    ],
    tags: ["Product Design", "Google", "AI"],
    gridSize: "large",
  },
  {
    id: "4",
    title: "time experiment",
    description: "Exploring temporal interfaces and how design can manipulate our perception of time.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1644088379091-d574269d422f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMHRlY2hub2xvZ3l8ZW58MXx8fHwxNzY3ODAwNDUzfDA&ixlib=rb-4.1.0&q=80&w=1080",
        description: "An interaction design experiment.",
      },
    ],
    tags: ["Interaction Design", "Experiment"],
    gridSize: "small",
  },
  {
    id: "5",
    title: "mono studio brand design",
    description: "Visual identity system for a modern design studio focusing on simplicity and impact.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1554941829-202a0b2403b8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjcmVhdGl2ZSUyMHN0dWRpb3xlbnwxfHx8fDE3Njc3MDc1NjR8MA&ixlib=rb-4.1.0&q=80&w=1080",
        description: "A branding and visual identity project.",
      },
    ],
    tags: ["Branding", "Visual Identity", "Typography"],
    gridSize: "medium",
  },
  {
    id: "6",
    title: "next generation assistant",
    description: "Reimagining AI assistants with empathy and context awareness at the core.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1602128110234-2d11c0aaadfe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwYXJjaGl0ZWN0dXJlfGVufDF8fHx8MTc2NzcwMjIyNHww&ixlib=rb-4.1.0&q=80&w=1080",
        description: "An AI assistant design.",
      },
    ],
    tags: ["AI", "UX", "Voice Design"],
    gridSize: "large",
  },
];

// Default CV data
const DEFAULT_CV_DATA: CVData = {
  personalInfo: {
    email: "itamardesign@gmail.com",
    mobile: "+ 972 (0)54 6495011",
    nationality: "Portuguese / Israeli",
    dateOfBirth: "25.8.1976",
  },
  philosophy: {
    quote: "A human being should be able to change a diaper, plan an invasion, butcher a hog, conn a ship, design a building, write a sonnet, balance accounts, build a wall, set a bone, comfort the dying, take orders, give orders, cooperate, act alone, solve equations, analyze a new problem, pitch manure, program a computer, cook a tasty meal, fight efficiently, die gallantly.\n\nSpecialization is for insects.",
    author: "Robert A. Heinlein",
  },
  education: [
    {
      id: "1",
      institution: "Scuola Politecnica di Design, Milan, Italy",
      location: "Milan, Italy",
      dates: "2005-2006",
      degree: "M.A. Master of Fine Arts",
      faculty: "Faculty of Transportation Design",
    },
    {
      id: "2",
      institution: "Bezalel Academy of Art and Design, Jerusalem, Israel",
      location: "Jerusalem, Israel",
      dates: "1999 – 2005",
      degree: "B.Des, Bachelor of Design",
      faculty: "Faculty of Industrial Design / Product Design",
    },
  ],
  workExperience: [
    {
      id: "1",
      company: "Camlyo / 12Handz",
      location: "Tel Aviv, Israel",
      dates: "2021 - Present",
      position: "Senior Brand & Marketing Design Lead",
      typeOfBusiness: "Online presence solutions for online service providers",
      responsibilities: "Overseeing the brands planning process inclusive of the definition of target consumers, and the development and the design of the marketing mix and strategies on the consumer brand-interaction in order to encourage increased purchase of the product.",
    },
    {
      id: "2",
      company: "L/H / TBWA",
      location: "Tel Aviv, Israel",
      dates: "2020 - 2021",
      position: "Senior Creative Art Director",
      typeOfBusiness: "Advertising",
      responsibilities: "Leading the concept, UX/UI design and execution of ground-breaking visual solutions for integrated, cross-channel initiatives in the digital and social sphere of top clients.",
    },
    {
      id: "3",
      company: "Ogilvy",
      location: "Tel Aviv, Israel",
      dates: "2019 - 2020",
      position: "Creative / Senior Art Director",
      typeOfBusiness: "Advertising",
      responsibilities: "Position required being responsible for contributing to the development of large-scale digital and OOH campaigns and experiences which focus on customer solutions, while simultaneously meeting advertiser goals.",
    },
    {
      id: "4",
      company: "Hooligans - a part of K Group",
      location: "Tel Aviv, Israel",
      dates: "2017 - 2019",
      position: "Creative / Senior Designer",
      typeOfBusiness: "Data driven creative agency",
      responsibilities: "Creating smart, impactful, and constantly optimizing consumer journeys and brand experiences by incorporating information architecture, web flows, UX/UI, for B2B SaaS brands.",
    },
    {
      id: "5",
      company: "AVRAHAM Adv.",
      location: "Tel Aviv, Israel",
      dates: "2016 - 2017",
      position: "Creative / Senior Art Director",
      typeOfBusiness: "Advertising",
      responsibilities: "Generating ideas and concepts in tandem with creative copywriting. Producing sketches, storyboards, art layouts based on creative visions and ideas. Understanding marketing initiatives, strategic positioning, and target audience.",
    },
    {
      id: "6",
      company: "TBWA / Yehoshua",
      location: "Tel Aviv, Israel",
      dates: "2015 - 2016",
      position: "Senior Art Director",
      typeOfBusiness: "Advertising",
      responsibilities: "The role involved producing creative and innovative ideas for the visual elements of advertising campaigns on various cross-media platforms for some markets' global leading brands.",
    },
    {
      id: "7",
      company: "Tamooz Marketing Communications",
      location: "Tel Aviv, Israel / Geneva, Switzerland",
      dates: "2012 - 2014",
      position: "Creative Director",
      typeOfBusiness: "Creative agency - Advertising / Visual communications",
      responsibilities: "Leading the creative team to create a plan and deliver a strategic vision for the company's clients.",
    },
  ],
  automotiveExperience: [
    {
      id: "1",
      company: "Green Ride",
      location: "Haifa, Israel",
      dates: "2012 - 2014",
      position: "Creative Director / Head Designer",
      typeOfBusiness: "Automotive startup",
      responsibilities: "Design team leader: concept ideation, concept development, Transportation Design, Graphic Design, UX/UI/GUI.",
    },
    {
      id: "2",
      company: "Fiat Chrysler Automobiles",
      location: "Turin, Italy",
      dates: "2007",
      position: "Exterior Designer",
      typeOfBusiness: "Automobile",
      responsibilities: "\"Concept car\" Directed by Roberto Giolito - Head of FIAT centro stile.",
    },
    {
      id: "3",
      company: "Alfa Romeo",
      location: "Arese, Italy",
      dates: "2007",
      position: "Interior Designer",
      typeOfBusiness: "Automotive - Color and trim",
      responsibilities: "Directed by Mr.Favilla / Mr.Maccolini Head designers.",
    },
    {
      id: "4",
      company: "Audi",
      location: "Milan, Italy",
      dates: "2006 - 2007",
      position: "Exterior Designer",
      typeOfBusiness: "Automotive",
      responsibilities: "\"A6 Avant 2015\" design team. Directed by Mr. Walter de Silva. Head designer for Audi group.",
    },
  ],
  otherSkills: [
    {
      id: "1",
      type: "school",
      name: "Le Cordon Bleu / College of Culinary Arts",
      location: "Boston, U.S.A",
      dates: "2005",
      title: "Chef de Cuisine",
      description: "Over 4 years in top restaurants in Israel, U.S.A. and Italy",
    },
    {
      id: "2",
      type: "course",
      name: "Lifeguard",
      location: "Israel",
      dates: "2004",
      title: "Professional lifeguard",
    },
    {
      id: "3",
      type: "organization",
      name: "IDF - Israel Defence Forces",
      location: "Israel",
      dates: "1994 - 1997",
      title: "Combat soldier / Commander",
    },
  ],
  languagesAndSoftware: {
    languages: [
      "Eagerly learning German",
      "English - fluent",
      "Italian - fluent",
      "Hebrew - fluent",
      "Spanish - proficient",
      "French - proficient",
      "Arabic - proficient",
    ],
    software: [
      "Adobe CC",
      "Photoshop, Illustrator, Indesign",
      "Premiere Pro",
      "Figma, XD, Sketch, Invision",
      "Autodesk Alias, Sketchup, Vray",
      "Microsoft 365, Wordpress, Elementor",
    ],
  },
  aboutMe: {
    paragraphs: [
      "Over my years of experience, I have had the opportunity to develop and conceptualize extraordinary, integrated, international B2C and B2B cross-media brand campaigns that have generated attention and engagement. I've managed to create creative and visual communication online and offline concepts.",
      "This required, among other skills, the overseeing and editing of content for screen and web design, as well as planning and supervision of shootings, film recordings, and digital campaigns, along with the creation of meaningful branding and websites as well as for service providers. In order to accomplish these projects successfully, I stay updated with new consumer groups, trends, and latest techniques and tools, as well as close cooperation and coordination with marketing and the various departments within the organization.",
    ],
  },
};

const OWLDUET_DESIGN_SYSTEM_PROJECT: Project = {
  id: "owlduet-design-system",
  title: "OwlDuet Labs Design System",
  client: "OwlDuet Labs",
  description:
    "A complete brand and product design system for OwlDuet Labs, translating an AI audio platform into a precise visual language, reusable UI components, and developer-ready design tokens.",
  images: [
    {
      url: "/owlduet-design-system/assets/portfolio-overview.svg",
      description: "OwlDuet Labs design system overview.",
    },
    {
      url: "/owlduet-design-system/assets/portfolio-logo-system.svg",
      description: "Logo construction and owl-eye ring system.",
    },
    {
      url: "/owlduet-design-system/assets/portfolio-components.svg",
      description: "Button, card, input, spacing, and motion system.",
    },
  ],
  logos: [
    {
      url: "/owlduet-design-system/assets/logo-system/lockup-horizontal.svg",
      description: "OwlDuet Labs horizontal lockup.",
    },
    {
      url: "/owlduet-design-system/assets/logo-system/eyes-mark.svg",
      description: "OwlDuet Labs owl-eye mark.",
    },
  ],
  typography: [
    {
      fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
      sampleText: "Reproducible AI for professional audio.",
    },
    {
      fontFamily: "DM Serif Display, Georgia, serif",
      sampleText: "Human and machine in duet.",
    },
    {
      fontFamily: "IBM Plex Mono, SFMono-Regular, Menlo, monospace",
      sampleText: "DESIGN TOKENS / COMPONENT SPECS",
    },
  ],
  tags: ["Brand Identity", "Design System", "UI Guidelines", "Product Design"],
  link: "/owlduet-design-system/brand-overview.html",
  displayOrder: -30,
  gridSize: "large",
  imageFit: "contain",
  colors: ["#0A0A0B", "#101012", "#B69656", "#F4EFE5", "#C9C5BC"],
  detailedText:
    "Client: OwlDuet Labs\nRole: Brand Identity, Design System, UI Guidelines\n\nOwlDuet Labs needed a system that could make a technical AI audio product feel intelligent, restrained, and trustworthy. The work defines a near-black lab aesthetic with a single warm gold accent, a logo built from mirrored owl-eye ring modules, and a complete UI foundation for future product and marketing surfaces.\n\nThe system covers logo construction, color tokens, typography, spacing, iconography, buttons, cards, inputs, motion rules, and React/CSS handoff guidance.\n\nFull design system: /owlduet-design-system/brand-overview.html",
  caseStudy: {
    oneLineSummary:
      "A precise brand and interface system for an on-device AI audio platform.",
    client: "OwlDuet Labs",
    context:
      "OwlDuet Labs sits at the intersection of professional audio and AI, so the identity needed to feel technical without becoming cold or generic.",
    challenge:
      "Create a visual system that communicates perception, intelligence, and collaboration while remaining practical for product UI, marketing pages, and developer handoff.",
    objectives: [
      "Define a memorable brand mark with a clear conceptual story.",
      "Build a restrained color and typography system for technical credibility.",
      "Create reusable interface primitives with documented states and motion.",
      "Package the system as a browsable design-system page for handoff.",
    ],
    strategyTitle: "A lab-grade identity built from one repeatable module",
    strategyDescription:
      "The owl-eye mark uses five concentric rings, echoing musical notation lines and the idea of two voices responding to one another. That same ring module becomes the basis for the icon language, creating consistency from logo to product UI.",
    whatWeDid: [
      {
        category: "Brand foundations",
        items: ["Logo construction", "Symbol story", "Color palette", "Typography"],
      },
      {
        category: "Interface system",
        items: ["Buttons", "Cards", "Inputs", "Segmented controls", "Motion states"],
      },
      {
        category: "Handoff",
        items: ["Design tokens", "CSS examples", "React component usage", "Accessibility states"],
      },
    ],
    deliverables:
      "Brand overview page, logo assets, icon system, component specifications, color and type tokens, spacing rules, and motion guidance.",
    role: "Brand Identity and Design System",
    whatMadeItWork: [
      "A single visual idea connects the logo, icons, and product surfaces.",
      "The near-black palette gives the brand a focused lab atmosphere.",
      "Component states and handoff examples make the system usable beyond presentation.",
    ],
  },
};

const HLG_WIREFRAME_PROJECT: Project = {
  id: "hlg-wireframe-analysis",
  title: "HLG Website Wireframe Analysis",
  client: "HLG",
  description:
    "A conversion-focused website wireframe analysis for HLG, sharpening the sales journey, audience split, proof logic, CTAs, and service structure.",
  images: [
    {
      url: "/hlg/hamlog-to-hlg-morph-hd.gif",
      description: "HLG logo morph animation and hero graphic.",
    },
    {
      url: "/icons-orange-preview.png",
      description: "HLG logistics icon system preview.",
    },
    {
      url: "/contact-icons-preview.png",
      description: "HLG contact icon system preview.",
    },
    {
      url: "/24-7h-orange-preview.png",
      description: "HLG 24/7 service graphic preview.",
    },
  ],
  logos: [
    {
      url: "/hlg/hamlog-to-hlg-morph-transparent.gif",
      description: "HLG animated brand mark.",
    },
  ],
  tags: ["UX Strategy", "Wireframe", "B2B Website", "Conversion"],
  link: "/hlg-wireframe-analysis/",
  gridSize: "large",
  imageFit: "contain",
  colors: ["#111111", "#FF541E", "#F7F5F1"],
  detailedText:
    "The HLG analysis reframes the page around a clearer buyer journey: need, trust, choose path, problem, solution, process, proof, and action. The recommended structure moves the company/job-seeker split higher, strengthens the main CTA to Personalbedarf anfragen, replaces weak metrics, and turns the service section into a practical decision tool.",
};

// Default page settings
const DEFAULT_PAGE_SETTINGS: PageSettings = {
  heroTitle: "Italus.",
  heroTitleFontSize: "204px",
  heroQuote: "A human being should be able to change a diaper, plan an invasion, butcher a hog, conn a ship, design a building, write a sonnet, balance accounts, build a wall, set a bone, comfort the dying, take orders, give orders, cooperate, act alone, solve equations, analyze a new problem, pitch manure, program a computer, cook a tasty meal, fight efficiently, die gallantly. Specialization is for insects.",
  heroBackgroundImage: undefined,
  heroStats: [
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
  ],
  workSectionTitle: "Works",
  customSections: [],
  footerLocation: "Made in Israel, USA, Italy, Portugal & Germany",
  cvUrl: undefined,
  backgroundColor: "#ffffff",
  textColor: "#000000",
  accentColor: "#000000",
  sectionBackgroundColor: "#f9fafb",
};

const CLIENT_NAME_PATTERNS: Array<[RegExp, string]> = [
  [/owlduet/i, "OwlDuet Labs"],
  [/hlg|hamlog/i, "HLG"],
  [/ahead/i, "Ahead Solutions"],
  [/gener8/i, "Gener8"],
  [/book wise/i, "Book Wise"],
  [/officesphere/i, "OfficeSphere"],
  [/clico/i, "Clico"],
  [/scuba libre/i, "Scuba Libre"],
  [/12handz/i, "12Handz"],
  [/huawei/i, "Huawei"],
  [/jeep/i, "Jeep"],
  [/lexus/i, "Lexus"],
  [/land rover/i, "Land Rover"],
  [/fiat/i, "Fiat"],
  [/audi/i, "Audi"],
  [/nespresso/i, "Nespresso"],
  [/microsoft/i, "Microsoft"],
  [/toyota|aygo|prius/i, "Toyota"],
  [/medtronic/i, "Medtronic"],
  [/novartis/i, "Novartis"],
  [/abbot|abbott/i, "Abbott"],
  [/ferring/i, "Ferring"],
  [/edwards/i, "Edwards Lifesciences"],
];

function inferClientName(project: Project) {
  if (project.client?.trim()) return project.client.trim();
  const haystack = `${project.title} ${project.description} ${project.link || ""}`;
  return CLIENT_NAME_PATTERNS.find(([pattern]) => pattern.test(haystack))?.[1] || "Self-initiated / Concept";
}

function sortProjectsByDisplayOrder(projectsToSort: Project[]) {
  return projectsToSort
    .map((project, index) => ({ project, index }))
    .sort((a, b) => {
      const orderA = typeof a.project.displayOrder === "number" ? a.project.displayOrder : Number.POSITIVE_INFINITY;
      const orderB = typeof b.project.displayOrder === "number" ? b.project.displayOrder : Number.POSITIVE_INFINITY;

      if (orderA !== orderB) return orderA - orderB;
      return a.index - b.index;
    })
    .map(({ project }) => project);
}

export default function App() {
  const [view, setView] = useState<View>(getInitialView);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  // Project id taken from the address bar (/work/<id>/...) until the projects have loaded
  const [pendingProjectId, setPendingProjectId] = useState<string | null>(() =>
    typeof window !== "undefined" ? projectIdFromPath(window.location.pathname) : null,
  );
  const [bookingOpen, setBookingOpen] = useState(false);
  // Where to put the Works list back when returning from a project
  const [portfolioScrollY, setPortfolioScrollY] = useState<number | null>(null);
  const [generatedProjects, setGeneratedProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem(GENERATED_PROJECTS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Subscribe to Firebase Auth state. Session persists across reloads automatically.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const signedIn = !!user;
      setIsAuthenticated(signedIn);
      // If the user gets signed out while on the admin view, bounce them to the portfolio.
      if (!signedIn) {
        setView((current) => (current === "admin" ? "portfolio" : current));
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const nextView = getInitialView();
      const projectId = projectIdFromPath(window.location.pathname);
      if (projectId) {
        setPendingProjectId(projectId);
      } else {
        setSelectedProject(null);
        setPendingProjectId(null);
      }
      setView(nextView);
      // Come back to the same place in the Works list
      const savedY = (event.state && typeof event.state.scrollY === "number") ? event.state.scrollY : null;
      if (nextView === "portfolio") setPortfolioScrollY(savedY);
      if (nextView === "project-detail") {
        window.setTimeout(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }), 360);
      }
    };

    // We restore scroll ourselves after the page transition
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
  
  // Use Firebase hooks
  const { projects, loading: projectsLoading, addProject, updateProject, deleteProject, updateProjectOrder } = useProjects();
  const { deletedProjectIds, loading: deletedProjectsLoading, hideProject } = useDeletedProjectIds();
  const { pageSettings, loading: settingsLoading, updatePageSettings } = usePageSettings();
  const { cvData, loading: cvLoading, updateCVData } = useCVData(DEFAULT_CV_DATA);

  // Use default settings while loading or if not available
  const currentSettings = pageSettings || DEFAULT_PAGE_SETTINGS;
  const currentProjects = useMemo(() => {
    const deletedProjectIdSet = new Set(deletedProjectIds);
    const staticProjects = [HLG_WIREFRAME_PROJECT, OWLDUET_DESIGN_SYSTEM_PROJECT];
    const editableProjects = projects.filter((project) => !deletedProjectIdSet.has(project.id)).map((project) => withArchivedMedia({
      ...project,
      client: inferClientName(project),
    }));
    const firebaseProjectKeys = new Set(
      editableProjects.flatMap((project) =>
        [project.id, project.link, project.title.trim().toLowerCase()].filter(Boolean) as string[],
      ),
    );
    const visibleStaticProjects = staticProjects.filter(
      (project) =>
        !deletedProjectIdSet.has(project.id) &&
        !firebaseProjectKeys.has(project.id) &&
        !firebaseProjectKeys.has(project.link || "") &&
        !firebaseProjectKeys.has(project.title.trim().toLowerCase()),
    );
    const staticProjectKeys = new Set(
      visibleStaticProjects.flatMap((project) => [
        project.id,
        project.link || "",
        project.title.trim().toLowerCase(),
      ]),
    );
    const migratedProjects = LEGACY_PORTFOLIO_PROJECTS.map(withArchivedMedia).filter(
      (project) =>
        !deletedProjectIdSet.has(project.id) &&
        !firebaseProjectKeys.has(project.id) &&
        !firebaseProjectKeys.has(project.link || "") &&
        !firebaseProjectKeys.has(project.title.trim().toLowerCase()) &&
        !staticProjectKeys.has(project.id) &&
        !staticProjectKeys.has(project.link || "") &&
        !staticProjectKeys.has(project.title.trim().toLowerCase()),
    );

    // Old-portfolio posts that nothing above covers yet
    const shown = [...visibleStaticProjects, ...editableProjects, ...migratedProjects];
    // A project deleted in the admin stays deleted: its Tumblr post isn't added back
    const deletedPostIds = deletedProjectIds.map((id) => id.match(/^(?:legacy|tumblr)-(\d+)$/)?.[1]).filter(Boolean) as string[];
    const coveredPostIds = new Set([...shown.map((project) => legacyPostId(project)).filter(Boolean) as string[], ...deletedPostIds]);
    const coveredTitles = new Set(shown.filter((project) => !project.link).map((project) => project.title.trim().toLowerCase()));
    const tumblrProjects = newProjectsFromTumblr(coveredPostIds, coveredTitles).filter((project) => !deletedProjectIdSet.has(project.id));

    // A generated project that has been saved in the admin lives in Firebase now; its local copy is stale
    const firebaseIds = new Set(projects.map((project) => project.id));
    const localOnlyGenerated = generatedProjects.filter((project) => !firebaseIds.has(project.id) && !deletedProjectIdSet.has(project.id));
    return sortProjectsByDisplayOrder([...localOnlyGenerated, ...visibleStaticProjects, ...editableProjects, ...migratedProjects, ...tumblrProjects]);
  }, [deletedProjectIds, generatedProjects, projects]);

  // Open the project named in the address once the list is ready
  useEffect(() => {
    if (!pendingProjectId) return;
    const match = currentProjects.find((project) => project.id === pendingProjectId);
    if (match) {
      setSelectedProject(match);
      setPendingProjectId(null);
      setView("project-detail");
      return;
    }
    if (!projectsLoading && !deletedProjectsLoading && currentProjects.length > 0) {
      // Unknown or removed project: fall back to the Works list
      setPendingProjectId(null);
      window.history.replaceState({}, "", "/#works");
      setView("portfolio");
    }
  }, [pendingProjectId, currentProjects, projectsLoading, deletedProjectsLoading]);

  useEffect(() => {
    if (!selectedProject) return;

    const refreshedProject = currentProjects.find((project) => project.id === selectedProject.id);
    if (!refreshedProject) {
      setSelectedProject(null);
      setView((current) => (current === "project-detail" ? "portfolio" : current));
      return;
    }

    if (refreshedProject !== selectedProject) {
      setSelectedProject(refreshedProject);
    }
  }, [currentProjects, selectedProject]);

  const handleLogin = async (email: string, password: string) => {
    setLoggingIn(true);
    setLoginError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
      startTransition(() => {
        setView("admin");
      });
      toast.success("Welcome back!");
    } catch (error: any) {
      const code = error?.code || "";
      const message =
        code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found"
          ? "Invalid email or password."
          : code === "auth/too-many-requests"
          ? "Too many attempts. Try again in a few minutes."
          : code === "auth/network-request-failed"
          ? "Network error. Check your connection."
          : "Sign-in failed. Please try again.";
      setLoginError(message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.warn("Sign-out failed:", error);
    }
    startTransition(() => {
      setView("portfolio");
    });
    toast.success("Logged out successfully");
  };

  const handleAddProject = async (projectData: Omit<Project, "id">) => {
    const currentTopOrder = currentProjects.reduce(
      (lowestOrder, project) =>
        typeof project.displayOrder === "number" ? Math.min(lowestOrder, project.displayOrder) : lowestOrder,
      Number.POSITIVE_INFINITY,
    );

    await addProject({
      ...projectData,
      displayOrder:
        typeof projectData.displayOrder === "number"
          ? projectData.displayOrder
          : Number.isFinite(currentTopOrder)
          ? currentTopOrder - 1
          : 1,
    });
  };

  const handleAddGeneratedProject = async (projectData: Omit<Project, "id">) => {
    const generatedProject: Project = {
      ...projectData,
      id: `generated-brand-${Date.now()}`,
      displayOrder: typeof projectData.displayOrder === "number" ? projectData.displayOrder : -Date.now(),
    };

    setGeneratedProjects((currentProjects) => {
      const updatedProjects = [generatedProject, ...currentProjects];
      try {
        localStorage.setItem(GENERATED_PROJECTS_STORAGE_KEY, JSON.stringify(updatedProjects));
      } catch (error) {
        console.warn("Could not persist generated project locally:", error);
      }
      return updatedProjects;
    });
  };

  const handleUpdateProject = async (id: string, projectData: Omit<Project, "id">) => {
    await updateProject(id, projectData);
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await hideProject(id);
      await deleteProject(id);
      toast.success("Project deleted successfully!");
    } catch (error: any) {
      toast.error(`Project could not be deleted: ${error.message || "Unknown error"}`);
      throw error;
    }
  };

  const handleReorderProjects = async (orderedProjects: Project[]) => {
    await updateProjectOrder(orderedProjects);
  };

  // Page settings handler
  const handleUpdatePageSettings = async (settings: PageSettings) => {
    try {
      await updatePageSettings(settings);
      toast.success("Page settings updated successfully!");
    } catch (error: any) {
      toast.error(`Failed to update settings: ${error.message}`);
    }
  };

  const handleProjectClick = (project: Project) => {
    // Remember where the visitor was, then give the project its own address
    window.history.replaceState({ ...(window.history.state || {}), scrollY: window.scrollY }, "");
    window.history.pushState({ project: project.id, fromSite: true }, "", projectPath(project));
    setSelectedProject(project);
    startTransition(() => {
      setView("project-detail");
    });
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }), 360);
  };

  const handleBackToPortfolio = () => {
    if (window.history.state?.fromSite) {
      // popstate restores the list and the scroll position
      window.history.back();
      return;
    }
    window.history.pushState({}, "", "/#works");
    setSelectedProject(null);
    startTransition(() => {
      setView("portfolio");
    });
    window.setTimeout(() => document.getElementById("works")?.scrollIntoView({ block: "start" }), 400);
  };

  const handleLightRailsBack = () => {
    window.history.pushState({}, "", "/");
    startTransition(() => setView("portfolio"));
  };

  const handleNavigateProject = (direction: "prev" | "next") => {
    if (!selectedProject) return;
    if (currentProjects.length === 0) return;
    
    const currentIndex = currentProjects.findIndex(p => p.id === selectedProject.id);
    if (currentIndex === -1) {
      setSelectedProject(currentProjects[0]);
      return;
    }
    let newIndex: number;
    
    if (direction === "prev") {
      newIndex = currentIndex > 0 ? currentIndex - 1 : currentProjects.length - 1;
    } else {
      newIndex = currentIndex < currentProjects.length - 1 ? currentIndex + 1 : 0;
    }
    
    const nextProject = currentProjects[newIndex];
    window.history.pushState({ project: nextProject.id, fromSite: true }, "", projectPath(nextProject));
    setSelectedProject(nextProject);
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }), 360);
  };

  return (
    <>
      {view !== "admin" && view !== "light-rails" && <BeeCursor />}

      <AnimatePresence mode="wait" initial={false}>
        {view === "portfolio" && (
          <motion.div key="portfolio" {...VIEW_TRANSITION}>
              <PortfolioPage
                projects={currentProjects}
                projectsLoading={projectsLoading || deletedProjectsLoading}
                restoreScrollY={portfolioScrollY}
              pageSettings={currentSettings}
              onAdminClick={() => startTransition(() => setView(isAuthenticated ? "admin" : "login"))}
              onProjectClick={handleProjectClick}
              onCVClick={() => startTransition(() => setView("cv"))}
              onContactClick={() => startTransition(() => setView("contact"))}
              onBookCoffeeClick={() => setBookingOpen(true)}
            />
          </motion.div>
        )}

        {view === "contact" && (
          <motion.div key="contact" {...VIEW_TRANSITION}>
            <ContactPage
              onBack={() => startTransition(() => setView("portfolio"))}
              onBookCoffeeClick={() => setBookingOpen(true)}
            />
          </motion.div>
        )}

        {view === "booking" && (
          <motion.div key="booking" {...VIEW_TRANSITION}>
            <CoffeeBookingPage onBack={() => startTransition(() => setView("portfolio"))} />
          </motion.div>
        )}

        {view === "light-rails" && (
          <motion.div key="light-rails" {...VIEW_TRANSITION}>
            <Suspense fallback={<LoadingFallback />}>
              <LightRailsExperience onBack={handleLightRailsBack} />
            </Suspense>
          </motion.div>
        )}

        {view === "cv" && (
          <motion.div key="cv" {...VIEW_TRANSITION}>
            <Suspense fallback={<LoadingFallback />}>
              <CVPage
                pageSettings={currentSettings}
                onBack={() => startTransition(() => setView("portfolio"))}
              />
            </Suspense>
          </motion.div>
        )}

        {view === "login" && (
          <motion.div key="login" {...VIEW_TRANSITION}>
            <Suspense fallback={<LoadingFallback />}>
              <LoginPage
                onLogin={handleLogin}
                onBack={() => startTransition(() => setView("portfolio"))}
                error={loginError}
                submitting={loggingIn}
              />
            </Suspense>
          </motion.div>
        )}

        {view === "admin" && isAuthenticated && (
          <motion.div key="admin" {...VIEW_TRANSITION}>
            <Suspense fallback={<LoadingFallback />}>
              <AdminDashboard
                projects={currentProjects}
                firebaseProjectCount={projects.length}
                onLogout={handleLogout}
                onAddProject={handleAddProject}
                onAddGeneratedProject={handleAddGeneratedProject}
                onUpdateProject={handleUpdateProject}
                onDeleteProject={handleDeleteProject}
                onReorderProjects={handleReorderProjects}
                onPreviewProject={handleProjectClick}
                onViewPortfolio={() => startTransition(() => setView("portfolio"))}
                pageSettings={currentSettings}
                onUpdatePageSettings={handleUpdatePageSettings}
              />
            </Suspense>
          </motion.div>
        )}

        {view === "project-detail" && !selectedProject && (
          <motion.div key="detail-loading" {...VIEW_TRANSITION}>
            <LoadingFallback />
          </motion.div>
        )}

        {view === "project-detail" && selectedProject && (
          <motion.div key={`detail-${selectedProject.id}`} {...VIEW_TRANSITION}>
            <Suspense fallback={<LoadingFallback />}>
              <ProjectDetailPage
                project={selectedProject}
                onBack={handleBackToPortfolio}
                onNavigate={handleNavigateProject}
                nextProject={(() => {
                  const index = currentProjects.findIndex((project) => project.id === selectedProject.id);
                  return currentProjects.length > 1 ? currentProjects[(index + 1) % currentProjects.length] : undefined;
                })()}
                onContactClick={() => {
                  window.history.pushState({}, "", "/");
                  startTransition(() => setView("contact"));
                }}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>

      <CoffeeBookingDialog open={bookingOpen} onOpenChange={setBookingOpen} />
      <Toaster position="bottom-right" />
    </>
  );
}
