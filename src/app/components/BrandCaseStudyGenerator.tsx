import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { generateBrandCaseStudy } from "../features/brandCaseStudy/api";
import { GeneratedResults } from "../features/brandCaseStudy/GeneratedResults";
import { LogoUploader } from "../features/brandCaseStudy/LogoUploader";
import {
  BRAND_TONES,
  INDUSTRIES,
  PROJECT_TYPES,
  type BrandCaseStudyRequest,
  type BrandCaseStudyResponse,
} from "../features/brandCaseStudy/types";
import type { Project } from "../App";

interface BrandCaseStudyGeneratorProps {
  onBack?: () => void;
  onCreateProject?: (project: Omit<Project, "id">) => Promise<void>;
  onProjectCreated?: () => void;
  embedded?: boolean;
}

const initialForm: BrandCaseStudyRequest = {
  logoDataUrl: "",
  clientName: "",
  industry: "",
  projectType: "",
  brandTone: "",
  businessDescription: "",
  optionalNotes: "",
};

export function BrandCaseStudyGenerator({
  onBack,
  onCreateProject,
  onProjectCreated,
  embedded = false,
}: BrandCaseStudyGeneratorProps) {
  const [logoPreviewUrl, setLogoPreviewUrl] = useState("");
  const [form, setForm] = useState(initialForm);
  const [result, setResult] = useState<BrandCaseStudyResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [validation, setValidation] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const missingFields = useMemo(() => {
    const missing: string[] = [];
    if (!logoPreviewUrl) missing.push("logo");
    return missing;
  }, [form, logoPreviewUrl]);

  const canGenerate = missingFields.length === 0;

  const update = (field: keyof BrandCaseStudyRequest, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setValidation("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canGenerate) {
      setValidation(`Please add: ${missingFields.join(", ")}.`);
      return;
    }

    setIsGenerating(true);
    setError("");
    setValidation("");
    try {
      const generated = await generateBrandCaseStudy({
        ...form,
        logoDataUrl: logoPreviewUrl,
        clientName: form.clientName.trim(),
        businessDescription: form.businessDescription.trim(),
        optionalNotes: form.optionalNotes?.trim() || undefined,
      });
      setResult(generated);
      window.setTimeout(() => document.getElementById("generated-results")?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : "Generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className={embedded ? "bg-white text-black" : "min-h-screen bg-white text-black"}>
      {!embedded && (
        <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
            <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-600 hover:text-black">
              <ArrowLeft className="h-4 w-4" />
              Back to portfolio
            </button>
            <span className="text-sm font-semibold">Italus.</span>
          </div>
        </header>
      )}

      <main className={embedded ? "py-4" : "mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20"}>
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="max-w-5xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.26em] text-gray-400">Portfolio tool</p>
          <h1 className="text-5xl font-semibold tracking-[-0.055em] sm:text-7xl">
            Logo to Brand
            <br />
            Case Study Generator
          </h1>
          <p className="mt-7 max-w-3xl text-lg leading-8 text-gray-600 sm:text-xl">
            Upload a logo, generate a complete portfolio narrative, then create real mockup visuals directly from
            the uploaded brand mark and editable AI image prompts.
          </p>
        </motion.div>

        <form onSubmit={submit} className="mt-14 space-y-8">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <Card className="rounded-none border-gray-200 shadow-none">
              <CardHeader>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">01</span>
                <CardTitle className="text-2xl">Upload the logo</CardTitle>
              </CardHeader>
              <CardContent>
                <LogoUploader
                  previewUrl={logoPreviewUrl}
                  onChange={(_file, preview) => {
                    setLogoPreviewUrl(preview);
                    setForm((current) => ({ ...current, logoDataUrl: preview }));
                    setValidation("");
                  }}
                />
                <p className="mt-4 text-sm leading-6 text-gray-500">
                  The logo is sent securely to the admin-only generator so AI can read the mark, infer the brand
                  direction, and use it as a mockup reference.
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-none border-gray-200 shadow-none">
              <CardHeader>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">02</span>
                <CardTitle className="text-2xl">Define the project</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="client-name">Client name</Label>
                  <Input id="client-name" className="mt-2" value={form.clientName} onChange={(e) => update("clientName", e.target.value)} />
                </div>
                <SelectField label="Industry" value={form.industry} options={INDUSTRIES} onChange={(value) => update("industry", value)} />
                <SelectField label="Project type" value={form.projectType} options={PROJECT_TYPES} onChange={(value) => update("projectType", value)} />
                <div className="sm:col-span-2">
                  <SelectField label="Brand tone" value={form.brandTone} options={BRAND_TONES} onChange={(value) => update("brandTone", value)} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="business-description">Short business description</Label>
                  <Textarea
                    id="business-description"
                    className="mt-2 min-h-28"
                    value={form.businessDescription}
                    onChange={(e) => update("businessDescription", e.target.value)}
                    placeholder="What does the business do, who is it for, and what makes it useful?"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="optional-notes">Optional notes</Label>
                  <Textarea
                    id="optional-notes"
                    className="mt-2 min-h-24"
                    value={form.optionalNotes}
                    onChange={(e) => update("optionalNotes", e.target.value)}
                    placeholder="Audience, launch context, desired applications, constraints, or other useful details."
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {validation && (
            <Alert variant="destructive">
              <AlertTitle>Project details needed</AlertTitle>
              <AlertDescription>{validation}</AlertDescription>
            </Alert>
          )}
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Generation did not complete</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col items-start justify-between gap-5 border-y border-gray-200 py-7 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold">Ready to build the presentation framework?</p>
              <p className="mt-1 text-sm text-gray-500">
                Uploading the logo is enough. The other fields are optional hints for sharper results.
              </p>
            </div>
            <Button type="submit" size="lg" disabled={isGenerating} className="liquid-glass-button liquid-glass-button-primary min-w-52 rounded-full text-white">
              {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {isGenerating ? "Reading logo..." : "Generate from logo"}
            </Button>
          </div>
        </form>

        {result && (
          <div id="generated-results" className="scroll-mt-24 pt-16">
            <GeneratedResults
              result={result}
              logoPreviewUrl={logoPreviewUrl}
              clientName={form.clientName || result.inferredClientName}
              onCreateProject={onCreateProject}
              onProjectCreated={onProjectCreated}
            />
          </div>
        )}
      </main>
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-black focus:ring-2 focus:ring-black/10"
      >
        <option value="">Select an option</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </div>
  );
}

export default BrandCaseStudyGenerator;
