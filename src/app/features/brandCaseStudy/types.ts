export const INDUSTRIES = [
  "SaaS / Tech",
  "Cybersecurity",
  "Restaurant / Hospitality",
  "Wine / Food",
  "Real Estate",
  "Beauty / Wellness",
  "Finance",
  "Healthtech",
  "Fashion",
  "Education",
  "Music / Creator Tools",
  "Law / Consulting",
  "Other",
] as const;

export const PROJECT_TYPES = [
  "Logo Design",
  "Rebrand",
  "Full Brand Identity",
  "Website Design",
  "Packaging",
  "Campaign",
  "Startup Launch",
] as const;

export const BRAND_TONES = [
  "Premium",
  "Minimal",
  "Bold",
  "Playful",
  "Luxury",
  "Corporate",
  "Warm",
  "Tech",
  "Editorial",
  "Rebellious",
] as const;

export interface BrandCaseStudyRequest {
  logoDataUrl: string;
  clientName: string;
  industry: string;
  projectType: string;
  brandTone: string;
  businessDescription: string;
  optionalNotes?: string;
}

export interface MockupDirection {
  name: string;
  whyItMatters: string;
  format: "square" | "landscape" | "portrait";
  imagePrompt: string;
}

export interface BrandCaseStudyResponse {
  inferredClientName: string;
  inferredIndustry: string;
  inferredProjectType: string;
  inferredBrandTone: string;
  summary: string;
  logoAnalysisPlaceholder: string;
  mockups: MockupDirection[];
  caseStudy: {
    projectOverview: string;
    challenge: string;
    strategy: string;
    solution: string;
    visualIdentitySystem: string;
    applications: string;
    impact: string;
  };
  linkedinPost: string;
  behanceIntro: string;
  websiteCaseStudyIntro: string;
}

export interface BrandImageRequest {
  prompt: string;
  format: MockupDirection["format"];
  logoDataUrl?: string;
}

export interface BrandImageResponse {
  imageDataUrl: string;
  revisedPrompt: string;
}
