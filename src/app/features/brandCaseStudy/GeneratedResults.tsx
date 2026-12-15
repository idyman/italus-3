import { useEffect, useState } from "react";
import { Download, Image as ImageIcon, Loader2, RefreshCw, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Textarea } from "../../components/ui/textarea";
import type { CaseStudy, Project } from "../../App";
import { generateBrandImage } from "./api";
import { CopyButton } from "./CopyButton";
import type { BrandCaseStudyResponse } from "./types";

const CASE_STUDY_LABELS: Record<keyof BrandCaseStudyResponse["caseStudy"], string> = {
  projectOverview: "Project overview",
  challenge: "Challenge",
  strategy: "Strategy",
  solution: "Solution",
  visualIdentitySystem: "Visual identity system",
  applications: "Applications",
  impact: "Impact",
};

const HD_WIDTH = 1920;
const HD_HEIGHT = 1080;

interface GeneratedResultsProps {
  result: BrandCaseStudyResponse;
  logoPreviewUrl: string;
  clientName: string;
  onCreateProject?: (project: Omit<Project, "id">) => Promise<void>;
  onProjectCreated?: () => void;
}

function TextResultCard({ title, text }: { title: string; text: string }) {
  return (
    <Card className="gap-4 rounded-none border-gray-200 shadow-none">
      <CardHeader className="flex-row items-start justify-between gap-4">
        <CardTitle className="text-xl">{title}</CardTitle>
        <CopyButton text={text} />
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-wrap leading-7 text-gray-700">{text}</p>
      </CardContent>
    </Card>
  );
}

function buildDetailedText(result: BrandCaseStudyResponse): string {
  return [
    result.websiteCaseStudyIntro,
    "",
    "Project Overview",
    result.caseStudy.projectOverview,
    "",
    "Challenge",
    result.caseStudy.challenge,
    "",
    "Strategy",
    result.caseStudy.strategy,
    "",
    "Solution",
    result.caseStudy.solution,
    "",
    "Visual Identity System",
    result.caseStudy.visualIdentitySystem,
    "",
    "Applications",
    result.caseStudy.applications,
    "",
    "Impact",
    result.caseStudy.impact,
  ].filter(Boolean).join("\n");
}

function buildCaseStudy(result: BrandCaseStudyResponse, clientName: string): CaseStudy {
  return {
    oneLineSummary: result.summary,
    client: clientName,
    context: result.caseStudy.projectOverview,
    challenge: result.caseStudy.challenge,
    strategyTitle: "Strategy",
    strategyDescription: result.caseStudy.strategy,
    deliverables: result.caseStudy.applications,
    role: result.inferredProjectType || "Brand identity",
    responsibilities: result.caseStudy.solution,
    resultsIntro: result.caseStudy.impact,
    whatMadeItWork: [
      result.caseStudy.visualIdentitySystem,
      result.caseStudy.applications,
    ].filter(Boolean),
    source: "Generated from the Logo to Brand Case Study Generator.",
  };
}

function loadGeneratedImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Generated image could not be prepared for HD export."));
    image.src = dataUrl;
  });
}

async function normalizeImageToHdCanvas(dataUrl: string): Promise<string> {
  const image = await loadGeneratedImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = HD_WIDTH;
  canvas.height = HD_HEIGHT;

  const context = canvas.getContext("2d");
  if (!context) return dataUrl;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

  const scale = Math.min(HD_WIDTH / image.naturalWidth, HD_HEIGHT / image.naturalHeight);
  const width = Math.round(image.naturalWidth * scale);
  const height = Math.round(image.naturalHeight * scale);
  const x = Math.round((HD_WIDTH - width) / 2);
  const y = Math.round((HD_HEIGHT - height) / 2);

  context.drawImage(image, x, y, width, height);
  return canvas.toDataURL("image/jpeg", 0.92);
}

export function GeneratedResults({
  result,
  logoPreviewUrl,
  clientName,
  onCreateProject,
  onProjectCreated,
}: GeneratedResultsProps) {
  const [promptDrafts, setPromptDrafts] = useState<string[]>([]);
  const [generatedImages, setGeneratedImages] = useState<Record<number, string>>({});
  const [imageErrors, setImageErrors] = useState<Record<number, string>>({});
  const [generatingIndex, setGeneratingIndex] = useState<number | null>(null);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [isSavingProject, setIsSavingProject] = useState(false);

  useEffect(() => {
    setPromptDrafts(result.mockups.map((mockup) => mockup.imagePrompt));
    setGeneratedImages({});
    setImageErrors({});
    setIsGeneratingAll(false);
  }, [result]);

  const generateImage = async (index: number, keepBatchRunning = false) => {
    const prompt = promptDrafts[index]?.trim();
    if (!prompt) {
      setImageErrors((current) => ({ ...current, [index]: "Add an image prompt first." }));
      return;
    }

    setGeneratingIndex(index);
    setImageErrors((current) => ({ ...current, [index]: "" }));
    try {
      const generated = await generateBrandImage({
        prompt: `${prompt}\n\nCompose this as a horizontal portfolio visual for a 1920 by 1080 canvas. Keep the logo and important details inside safe margins so nothing important is cropped.`,
        format: "landscape",
        logoDataUrl: logoPreviewUrl,
      });
      const hdImageDataUrl = await normalizeImageToHdCanvas(generated.imageDataUrl);
      setGeneratedImages((current) => ({ ...current, [index]: hdImageDataUrl }));
    } catch (error) {
      setImageErrors((current) => ({
        ...current,
        [index]: error instanceof Error ? error.message : "Image generation failed.",
      }));
    } finally {
      if (!keepBatchRunning) setGeneratingIndex(null);
    }
  };

  const generateAllImages = async () => {
    setIsGeneratingAll(true);
    try {
      for (const index of result.mockups.keys()) {
        await generateImage(index, true);
      }
    } finally {
      setGeneratingIndex(null);
      setIsGeneratingAll(false);
    }
  };

  const downloadImage = (index: number) => {
    const imageUrl = generatedImages[index];
    if (!imageUrl) return;

    const filename = `${clientName || "brand"}-${result.mockups[index].name}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `${filename || "brand-mockup"}.jpg`;
    link.click();
  };

  const saveToWorks = async () => {
    if (!onCreateProject) return;

    setIsSavingProject(true);
    try {
      const projectName = clientName || result.inferredClientName || "Generated Brand";
      const sortedImageEntries = Object.entries(generatedImages)
        .map(([index, dataUrl]) => [Number(index), dataUrl] as const)
        .sort(([a], [b]) => a - b);

      const images = sortedImageEntries.length > 0
        ? sortedImageEntries.map(([index, dataUrl]) => ({
            url: dataUrl,
            description: result.mockups[index]?.name || `${projectName} generated mockup ${index + 1}`,
          }))
        : [{ url: logoPreviewUrl, description: `${projectName} logo` }];

      await onCreateProject({
        title: projectName,
        client: projectName,
        description: result.websiteCaseStudyIntro || result.summary,
        detailedText: buildDetailedText(result),
        tags: [
          result.inferredProjectType || "Brand Identity",
          result.inferredIndustry,
          result.inferredBrandTone,
        ].filter(Boolean),
        images,
        logos: [{ url: logoPreviewUrl, description: `${projectName} logo` }],
        colors: [],
        typography: [],
        motion: [],
        mockups: [],
        caseStudy: buildCaseStudy(result, projectName),
        gridSize: "medium",
        imageFit: sortedImageEntries.length > 0 ? "cover" : "contain",
      });

      toast.success("Generated project added to Works");
      onProjectCreated?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Project could not be added.");
    } finally {
      setIsSavingProject(false);
    }
  };

  return (
    <section className="space-y-12 border-t border-gray-200 pt-14">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:items-center">
        <div className="flex min-h-52 items-center justify-center rounded-xl border bg-gray-50 p-8">
          <img src={logoPreviewUrl} alt={`${clientName} logo`} className="max-h-36 max-w-full object-contain" />
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-gray-400">Generated direction</p>
          <h2 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">{clientName}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {[result.inferredIndustry, result.inferredProjectType, result.inferredBrandTone].filter(Boolean).map((label) => (
              <Badge key={label} variant="outline">{label}</Badge>
            ))}
          </div>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600">{result.summary}</p>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-400">{result.logoAnalysisPlaceholder}</p>
          {onCreateProject && (
            <Button
              type="button"
              className="mt-6 bg-black text-white hover:bg-gray-800"
              onClick={() => void saveToWorks()}
              disabled={isSavingProject || isGeneratingAll || generatingIndex !== null}
            >
              {isSavingProject ? <Loader2 className="animate-spin" /> : <Save />}
              {isSavingProject ? "Adding to Works..." : "Add to Works"}
            </Button>
          )}
        </div>
      </div>

      <div>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gray-400">
              AI image generator
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Industry-relevant mockups</h2>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <span className="text-sm text-gray-400">{result.mockups.length} directions</span>
            <Button
              type="button"
              variant="outline"
              onClick={() => void generateAllImages()}
              disabled={generatingIndex !== null || isGeneratingAll}
            >
              {isGeneratingAll ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {isGeneratingAll ? "Generating all..." : "Generate all images"}
            </Button>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {result.mockups.map((mockup, index) => (
            <Card key={`${mockup.name}-${index}`} className="rounded-none border-gray-200 shadow-none">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Badge variant="outline" className="mb-3 uppercase">HD 1920x1080</Badge>
                    <CardTitle className="text-xl">{mockup.name}</CardTitle>
                  </div>
                  <span className="text-3xl font-light text-gray-200">{String(index + 1).padStart(2, "0")}</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="leading-7 text-gray-600">{mockup.whyItMatters}</p>
                {generatedImages[index] ? (
                  <div className="aspect-video overflow-hidden rounded-lg border border-gray-200 bg-white">
                    <img
                      src={generatedImages[index]}
                      alt={`AI-generated ${mockup.name} direction`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 text-gray-400">
                    <div className="text-center">
                      <ImageIcon className="mx-auto h-7 w-7" />
                      <p className="mt-2 text-sm">Generate a visual for this direction</p>
                    </div>
                  </div>
                )}
                <div className="rounded-lg bg-gray-50 p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
                      Editable image prompt
                    </span>
                    <CopyButton text={promptDrafts[index] || mockup.imagePrompt} label="Copy prompt" />
                  </div>
                  <Textarea
                    value={promptDrafts[index] ?? mockup.imagePrompt}
                    onChange={(event) => {
                      const nextPrompts = [...promptDrafts];
                      nextPrompts[index] = event.target.value;
                      setPromptDrafts(nextPrompts);
                    }}
                    className="min-h-36 resize-y border-gray-200 bg-white text-sm leading-6"
                  />
                </div>
                {imageErrors[index] && (
                  <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{imageErrors[index]}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => void generateImage(index)}
                    disabled={generatingIndex !== null || isGeneratingAll}
                    className="bg-black text-white hover:bg-gray-800"
                  >
                    {generatingIndex === index ? (
                      <Loader2 className="animate-spin" />
                    ) : generatedImages[index] ? (
                      <RefreshCw />
                    ) : (
                      <Sparkles />
                    )}
                    {generatingIndex === index
                      ? "Generating image..."
                      : generatedImages[index]
                        ? "Regenerate"
                        : "Generate image"}
                  </Button>
                  {generatedImages[index] && (
                    <Button type="button" variant="outline" onClick={() => downloadImage(index)}>
                      <Download />
                      Download JPG
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gray-400">AI text generator</p>
        <h2 className="mb-6 mt-2 text-3xl font-semibold tracking-[-0.03em]">Case study</h2>
        <div className="grid gap-5">
          {Object.entries(result.caseStudy).map(([key, text]) => (
            <TextResultCard
              key={key}
              title={CASE_STUDY_LABELS[key as keyof BrandCaseStudyResponse["caseStudy"]]}
              text={text}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <TextResultCard title="LinkedIn post" text={result.linkedinPost} />
        <TextResultCard title="Behance intro" text={result.behanceIntro} />
        <TextResultCard title="Website portfolio intro" text={result.websiteCaseStudyIntro} />
      </div>
    </section>
  );
}
