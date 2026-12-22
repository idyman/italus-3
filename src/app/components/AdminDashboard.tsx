import type { Project, PageSettings, ProjectImage, TypographyItem, MotionItem, MockupItem, CustomSection, CaseStudy } from "../App";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Card } from "./ui/card";
import { Eye, LogOut, Plus, Pencil, Trash2, X, Save, Sparkles, GripVertical, FileUp } from "lucide-react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { IPhoneMockup } from "./iPhoneMockup";
import { ProjectImageManager } from "./ProjectImageManager";
import { HeroImageManager } from "./HeroImageManager";
import { LogoManager } from "./LogoManager";
import { TypographyManager } from "./TypographyManager";
import { MotionManager } from "./MotionManager";
import { MockupManager } from "./admin/MockupManager";
import { CaseStudyManager } from "./admin/CaseStudyManager";
import { CVUploader } from "./admin/CVUploader";
import { BrandCaseStudyGenerator } from "./BrandCaseStudyGenerator";
import { FirebaseVideoUploader } from "./admin/FirebaseVideoUploader";
import { FirebaseImageUploader } from "./admin/FirebaseImageUploader";
import { toast } from "sonner";
import { getProjectTagClassName, getProjectTagStyle } from "./projectTagStyles";
import { uploadFileToPath } from "../../lib/uploadFile";
import { normalizeProjectLink } from "../../lib/projectLinks";
import { WORK_TOPICS, projectTopics, type WorkTopicId } from "../../lib/projectDisplay";

interface AdminDashboardProps {
  projects: Project[];
  firebaseProjectCount?: number;
  onLogout: () => void;
  onAddProject: (project: Omit<Project, "id">) => Promise<void>;
  onAddGeneratedProject: (project: Omit<Project, "id">) => Promise<void>;
  onUpdateProject: (id: string, project: Omit<Project, "id">) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onReorderProjects: (orderedProjects: Project[]) => Promise<void>;
  onPreviewProject: (project: Project) => void;
  onViewPortfolio: () => void;
  pageSettings: PageSettings;
  onUpdatePageSettings: (settings: PageSettings) => void;
}

type TabType = "projects" | "settings" | "generator";

const HTML_PROJECT_ALLOWED_EXTENSIONS = [
  "html",
  "htm",
  "css",
  "js",
  "mjs",
  "json",
  "txt",
  "xml",
  "svg",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "mp4",
  "webm",
  "mov",
  "mp3",
  "wav",
  "ogg",
  "woff",
  "woff2",
  "pdf",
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

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "html-project";
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getFileRelativePath(file: File): string {
  const withDirectory = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
  return (withDirectory || file.name).replace(/^\/+/, "");
}

function getProjectRelativePath(file: File, indexPath: string): string {
  const filePath = getFileRelativePath(file);
  const indexDirectory = indexPath.includes("/") ? indexPath.split("/").slice(0, -1).join("/") : "";
  const normalized = indexDirectory && filePath.startsWith(`${indexDirectory}/`)
    ? filePath.slice(indexDirectory.length + 1)
    : filePath;

  return normalized.replace(/^\.?\//, "");
}

function extensionForFileName(fileName: string): string {
  return fileName.split(".").pop()?.toLowerCase() || "";
}

function isRewritableTextAsset(fileName: string): boolean {
  return ["html", "htm", "css", "js", "mjs", "json", "txt", "xml"].includes(extensionForFileName(fileName));
}

function relativePathFromFile(fromFilePath: string, targetPath: string): string {
  const fromParts = fromFilePath.split("/").slice(0, -1).filter(Boolean);
  const targetParts = targetPath.split("/").filter(Boolean);

  while (fromParts.length && targetParts.length && fromParts[0] === targetParts[0]) {
    fromParts.shift();
    targetParts.shift();
  }

  return [...fromParts.map(() => ".."), ...targetParts].join("/");
}

function rewriteAssetReferences(
  html: string,
  urlByRelativePath: Map<string, string>,
  sourceRelativePath = "index.html",
): string {
  let rewritten = html;
  const entries = Array.from(urlByRelativePath.entries()).sort((a, b) => b[0].length - a[0].length);

  for (const [relativePath, url] of entries) {
    const fromSource = relativePathFromFile(sourceRelativePath, relativePath);
    const variants = new Set([
      relativePath,
      `./${relativePath}`,
      fromSource,
      fromSource.startsWith("../") ? fromSource : `./${fromSource}`,
      relativePath.replace(/ /g, "%20"),
      `./${relativePath.replace(/ /g, "%20")}`,
      fromSource.replace(/ /g, "%20"),
      fromSource.startsWith("../") ? fromSource.replace(/ /g, "%20") : `./${fromSource.replace(/ /g, "%20")}`,
    ]);

    for (const variant of variants) {
      rewritten = rewritten.split(variant).join(url);
    }
  }

  return rewritten;
}

function createHtmlProjectPreviewFile(title: string, description: string): File {
  const safeTitle = escapeXml(title);
  const safeDescription = escapeXml(description);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" role="img" aria-labelledby="title desc">
  <title id="title">${safeTitle}</title>
  <desc id="desc">${safeDescription}</desc>
  <rect width="1920" height="1080" fill="#fff"/>
  <rect x="72" y="72" width="1776" height="936" fill="#0A0A0B"/>
  <text x="160" y="190" fill="#B69656" font-family="IBM Plex Mono, SFMono-Regular, Menlo, monospace" font-size="24" letter-spacing="6">HTML PROJECT</text>
  <text x="160" y="330" fill="#F7F3EC" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="92" font-weight="700" letter-spacing="-4">${safeTitle}</text>
  <text x="160" y="430" fill="#C9C5BC" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="34">${safeDescription}</text>
  <rect x="160" y="570" width="460" height="76" fill="#F7F3EC"/>
  <text x="210" y="620" fill="#0A0A0B" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="22" font-weight="700">OPEN LIVE PAGE</text>
  <g transform="translate(1280 318)" fill="none" stroke="#B69656" stroke-width="18">
    <circle cx="110" cy="110" r="96"/>
    <circle cx="110" cy="110" r="68"/>
    <circle cx="110" cy="110" r="40"/>
    <circle cx="300" cy="110" r="96"/>
    <circle cx="300" cy="110" r="68"/>
    <circle cx="300" cy="110" r="40"/>
  </g>
</svg>`;
  return new File([svg], "portfolio-preview.svg", { type: "image/svg+xml" });
}

export function AdminDashboard({
  projects,
  firebaseProjectCount,
  onLogout,
  onAddProject,
  onAddGeneratedProject,
  onUpdateProject,
  onDeleteProject,
  onReorderProjects,
  onPreviewProject,
  onViewPortfolio,
  pageSettings,
  onUpdatePageSettings,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>("projects");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [deletingProjectIds, setDeletingProjectIds] = useState<Set<string>>(() => new Set());
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
  // Same topics as the public Works filter, plus a text search
  const [adminTopic, setAdminTopic] = useState<WorkTopicId | "all">("all");
  const [adminSearch, setAdminSearch] = useState("");
  const [dragOverProjectId, setDragOverProjectId] = useState<string | null>(null);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [isUploadingHtmlProject, setIsUploadingHtmlProject] = useState(false);
  const saveInFlightRef = useRef(false);
  const projectFormPanelRef = useRef<HTMLDivElement | null>(null);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(auth.currentUser?.email ?? null);
  const [htmlProjectForm, setHtmlProjectForm] = useState({
    title: "",
    client: "",
    description: "",
    tags: "Web Design, Design System, Product Design",
    files: [] as File[],
  });

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => setSignedInEmail(user?.email ?? null));
  }, []);

  // Project form data
  const [projectFormData, setProjectFormData] = useState({
    title: "",
    client: "",
    description: "",
    detailedText: "",
    tags: "",
    link: "",
    previewVideoUrl: "",
    displayOrder: undefined as number | undefined,
    gridSize: "medium" as "small" | "medium" | "large",
    imageFit: "cover" as "cover" | "contain" | "cover-top" | "cover-center" | "cover-bottom",
    images: [] as ProjectImage[],
    colors: [] as string[],
    logos: [] as ProjectImage[],
    typography: [] as TypographyItem[],
    motion: [] as MotionItem[],
    mockups: [] as MockupItem[],
    caseStudy: undefined as CaseStudy | undefined,
    brandGuideUrl: "",
    previewImageUrl: "",
  });

  // Project handlers
  const submitProject = async () => {
    if (saveInFlightRef.current) return;

    const title = projectFormData.title.trim();
    const description = projectFormData.description.trim();
    const parsedTags = projectFormData.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (!title) {
      toast.error("Project title is required");
      return;
    }
    if (!description) {
      toast.error("Short description is required");
      return;
    }
    if (parsedTags.length === 0) {
      toast.error("Add at least one tag");
      return;
    }

    const projectData = {
      title,
      client: projectFormData.client.trim() || undefined,
      description,
      detailedText: projectFormData.detailedText,
      tags: parsedTags,
      link: normalizeProjectLink(projectFormData.link),
      previewVideoUrl: projectFormData.previewVideoUrl || undefined,
      displayOrder: projectFormData.displayOrder,
      gridSize: projectFormData.gridSize,
      imageFit: projectFormData.imageFit,
      images: projectFormData.images,
      colors: projectFormData.colors,
      logos: projectFormData.logos,
      typography: projectFormData.typography,
      motion: projectFormData.motion,
      mockups: projectFormData.mockups,
      caseStudy: projectFormData.caseStudy,
      brandGuideUrl: projectFormData.brandGuideUrl.trim() || undefined,
      previewImageUrl: projectFormData.previewImageUrl.trim() || undefined,
    };

    saveInFlightRef.current = true;
    setIsSavingProject(true);
    try {
      if (editingProject) {
        await onUpdateProject(editingProject.id, projectData);
        toast.success("Project updated");
      } else {
        await onAddProject(projectData);
        toast.success("Project created");
      }
      resetProjectForm();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error(`Project could not be saved: ${message}`);
    } finally {
      saveInFlightRef.current = false;
      setIsSavingProject(false);
    }
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitProject();
  };

  const handleHtmlProjectFilesChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setHtmlProjectForm((current) => ({
      ...current,
      files: Array.from(event.target.files || []),
    }));
  };

  const handleHtmlProjectSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const title = htmlProjectForm.title.trim();
    const description = htmlProjectForm.description.trim();
    const files = htmlProjectForm.files;
    const tags = htmlProjectForm.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (!title) {
      toast.error("HTML project title is required");
      return;
    }
    if (!description) {
      toast.error("Short description is required");
      return;
    }
    if (tags.length === 0) {
      toast.error("Add at least one tag");
      return;
    }
    if (files.length === 0) {
      toast.error("Choose the HTML project folder or files");
      return;
    }

    const indexFile = files.find((file) => /(^|\/)index\.html?$/i.test(getFileRelativePath(file)));
    if (!indexFile) {
      toast.error('The upload must include an "index.html" file');
      return;
    }

    setIsUploadingHtmlProject(true);
    try {
      const createdAt = Date.now();
      const slug = `${slugify(title)}-${createdAt}`;
      const indexPath = getFileRelativePath(indexFile);
      const assetFiles = files.filter((file) => file !== indexFile);
      const binaryAssetFiles = assetFiles.filter((file) => !isRewritableTextAsset(file.name));
      const textAssetFiles = assetFiles.filter((file) => isRewritableTextAsset(file.name));
      const urlByRelativePath = new Map<string, string>();

      for (const file of binaryAssetFiles) {
        const relativePath = getProjectRelativePath(file, indexPath);
        const downloadUrl = await uploadFileToPath(file, `html-projects/${slug}/${relativePath}`, {
          maxSizeBytes: 25 * 1024 * 1024,
          allowedExtensions: HTML_PROJECT_ALLOWED_EXTENSIONS,
        });
        urlByRelativePath.set(relativePath, downloadUrl);
      }

      for (const file of textAssetFiles) {
        const relativePath = getProjectRelativePath(file, indexPath);
        const originalText = await file.text();
        const rewrittenText = rewriteAssetReferences(originalText, urlByRelativePath, relativePath);
        const rewrittenFile = new File([rewrittenText], file.name, { type: file.type || undefined });
        const downloadUrl = await uploadFileToPath(rewrittenFile, `html-projects/${slug}/${relativePath}`, {
          maxSizeBytes: 25 * 1024 * 1024,
          allowedExtensions: HTML_PROJECT_ALLOWED_EXTENSIONS,
        });
        urlByRelativePath.set(relativePath, downloadUrl);
      }

      const originalHtml = await indexFile.text();
      const rewrittenHtml = rewriteAssetReferences(originalHtml, urlByRelativePath);
      const htmlFile = new File([rewrittenHtml], "index.html", { type: "text/html" });
      const indexUrl = await uploadFileToPath(htmlFile, `html-projects/${slug}/index.html`, {
        maxSizeBytes: 25 * 1024 * 1024,
        allowedExtensions: ["html", "htm"],
        defaultContentType: "text/html",
      });
      const previewFile = createHtmlProjectPreviewFile(title, description);
      const previewUrl = await uploadFileToPath(previewFile, `html-projects/${slug}/portfolio-preview.svg`, {
        maxSizeBytes: 1024 * 1024,
        allowedExtensions: ["svg"],
        defaultContentType: "image/svg+xml",
      });

      const projectData: Omit<Project, "id"> = {
        title,
        client: htmlProjectForm.client.trim() || undefined,
        description,
        detailedText: `Client: ${htmlProjectForm.client.trim() || title}
Role: HTML Project / Web Design

Uploaded from the admin HTML project importer. The local HTML files were copied to Firebase Storage and asset references were rewritten so the page can run from Firebase.

Live page: ${indexUrl}`,
        tags,
        link: indexUrl,
        displayOrder: -Date.now(),
        gridSize: "large",
        imageFit: "contain",
        images: [
          {
            url: previewUrl,
            description: `${title} HTML project preview.`,
          },
        ],
        colors: [],
        logos: [],
        typography: [],
        motion: [],
        mockups: [],
      };

      await onAddProject(projectData);
      setHtmlProjectForm({
        title: "",
        client: "",
        description: "",
        tags: "Web Design, Design System, Product Design",
        files: [],
      });
      toast.success("HTML project uploaded and added to Works");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error(`HTML project upload failed: ${message}`);
    } finally {
      setIsUploadingHtmlProject(false);
    }
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setProjectFormData({
      title: project.title,
      client: project.client || "",
      description: project.description,
      detailedText: project.detailedText || "",
      tags: project.tags.join(", "),
      link: normalizeProjectLink(project.link) || "",
      previewVideoUrl: project.previewVideoUrl || "",
      displayOrder: project.displayOrder,
      gridSize: project.gridSize || "medium",
      imageFit: project.imageFit || "cover",
      images: project.images || [],
      colors: project.colors || [],
      logos: project.logos || [],
      typography: project.typography || [],
      motion: project.motion || [],
      mockups: project.mockups || [],
      caseStudy: project.caseStudy || undefined,
      brandGuideUrl: project.brandGuideUrl || "",
      previewImageUrl: project.previewImageUrl || "",
    });
    setIsFormOpen(true);
    window.setTimeout(() => {
      projectFormPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  };

  const resetProjectForm = () => {
    setProjectFormData({
      title: "",
      client: "",
      description: "",
      detailedText: "",
      tags: "",
      link: "",
      previewVideoUrl: "",
      displayOrder: undefined,
      gridSize: "medium",
      imageFit: "cover",
      images: [],
      colors: [],
      logos: [],
      typography: [],
      motion: [],
      mockups: [],
      caseStudy: undefined,
      brandGuideUrl: "",
      previewImageUrl: "",
    });
    setEditingProject(null);
    setIsFormOpen(false);
    saveInFlightRef.current = false;
    setIsSavingProject(false);
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setIsFormOpen(false);
    resetProjectForm();
  };

  const renderProjectPreview = (project: Project) => {
    const mockupPreviews = project.mockups?.slice(0, 3) || [];

    if (mockupPreviews.length > 0) {
      return (
        <div className="flex h-full items-end justify-center gap-2 bg-gradient-to-br from-gray-50 to-gray-200 p-4">
          {mockupPreviews.map((mockup, index) => (
            <IPhoneMockup
              key={`${mockup.id || mockup.imageUrl}-admin-preview-${index}`}
              screenImage={mockup.imageUrl}
              alt={mockup.title || `${project.title} screen ${index + 1}`}
              className="h-[170px] w-[82px]"
              frameClassName="origin-top-left scale-[0.23]"
            />
          ))}
        </div>
      );
    }

    if (project.previewVideoUrl) {
      return (
        <video
          src={project.previewVideoUrl}
          poster={project.images?.[0]?.url}
          muted
          playsInline
          loop
          autoPlay
          preload="metadata"
          className="h-full w-full object-cover"
        />
      );
    }

    if (project.images?.[0]?.url) {
      return (
        <ImageWithFallback
          src={project.images[0].url}
          alt={project.title}
          className="h-full w-full object-cover"
        />
      );
    }

    return (
      <div className="flex h-full items-center justify-center text-sm text-gray-400">
        No preview media
      </div>
    );
  };

  const handleDeleteClick = async (project: Project) => {
    if (deletingProjectIds.has(project.id)) return;
    if (!confirm("Are you sure you want to delete this project? This action cannot be undone.")) return;

    setDeletingProjectIds((current) => {
      const next = new Set(current);
      next.add(project.id);
      return next;
    });

    try {
      await onDeleteProject(project.id);
      if (editingProject?.id === project.id) resetProjectForm();
    } catch (error) {
      console.warn("Project delete failed:", error);
    } finally {
      setDeletingProjectIds((current) => {
        const next = new Set(current);
        next.delete(project.id);
        return next;
      });
    }
  };

  const handleProjectDrop = async (targetProjectId: string) => {
    if (!draggedProjectId || draggedProjectId === targetProjectId || isSavingOrder) {
      setDraggedProjectId(null);
      setDragOverProjectId(null);
      return;
    }

    const draggedIndex = projects.findIndex((project) => project.id === draggedProjectId);
    const targetIndex = projects.findIndex((project) => project.id === targetProjectId);

    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggedProjectId(null);
      setDragOverProjectId(null);
      return;
    }

    const reorderedProjects = [...projects];
    const [draggedProject] = reorderedProjects.splice(draggedIndex, 1);
    reorderedProjects.splice(targetIndex, 0, draggedProject);

    setIsSavingOrder(true);
    try {
      await onReorderProjects(reorderedProjects);
      toast.success("Project order updated");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error(`Project order could not be saved: ${message}`);
    } finally {
      setIsSavingOrder(false);
      setDraggedProjectId(null);
      setDragOverProjectId(null);
    }
  };

  // CV URL Handler - Users paste CV URL instead of uploading
  const handleCVUrlUpdate = (url: string) => {
    onUpdatePageSettings({ ...pageSettings, cvUrl: url });
    toast.success('CV URL updated successfully!');
  };

  const updateHeroStat = (index: number, field: "value" | "label", value: string) => {
    const currentStats = pageSettings.heroStats?.length ? pageSettings.heroStats : DEFAULT_HERO_STATS;
    const nextStats = Array.from({ length: 4 }, (_, statIndex) => ({
      ...(currentStats[statIndex] || DEFAULT_HERO_STATS[statIndex]),
    }));

    nextStats[index] = {
      ...nextStats[index],
      [field]: value,
    };

    onUpdatePageSettings({ ...pageSettings, heroStats: nextStats });
  };


  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b-2 border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col items-start justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5 md:flex-row md:items-center">
          <h1 
            style={{
              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', system-ui, sans-serif",
              fontSize: '28px',
              lineHeight: 1.2,
              fontWeight: 700,
              letterSpacing: '-0.02em'
            }}
          >
            Admin Dashboard
          </h1>
          <div className="flex w-full flex-wrap items-center gap-2 sm:gap-3 md:w-auto md:justify-end">
            <div
              className={`max-w-full truncate rounded-md border-2 px-3 py-2 text-xs font-medium ${
                signedInEmail
                  ? "bg-green-50 border-green-300 text-green-800"
                  : "bg-red-50 border-red-300 text-red-800"
              }`}
              style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif" }}
              title="The email Firebase Storage/Firestore rules see"
            >
              {signedInEmail ? (
                <>
                  <span className="opacity-60 mr-1">Signed in:</span>
                    <span className="font-semibold">{signedInEmail}</span>
                </>
              ) : (
                "⚠️ Not signed in — uploads will fail"
              )}
            </div>
            <button
              onClick={onViewPortfolio}
              className="liquid-glass-button liquid-glass-button-dark rounded-full px-6 py-2.5 transition-all"
              style={{
                fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                fontSize: '15px',
                fontWeight: 500,
                letterSpacing: '-0.01em'
              }}
            >
              View Portfolio
            </button>
            <button 
              onClick={onLogout}
              className="liquid-glass-button liquid-glass-button-primary flex items-center gap-2 rounded-full px-6 py-2.5 text-white transition-all"
              style={{
                fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                fontSize: '15px',
                fontWeight: 500,
                letterSpacing: '-0.01em'
              }}
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Tabs */}
        <div className="mb-10 flex gap-2 border-b-2 border-gray-200 bg-white rounded-t-lg overflow-hidden">
          <button
            onClick={() => handleTabChange("projects")}
            className={`px-8 py-4 border-b-4 transition-all ${
              activeTab === "projects"
                ? "border-black text-black bg-gray-50 font-semibold"
                : "border-transparent text-gray-500 hover:text-black hover:bg-gray-50"
            }`}
            style={{
              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
              fontSize: '16px',
              fontWeight: activeTab === "projects" ? 600 : 400,
              letterSpacing: '-0.01em'
            }}
          >
            Projects <span className="ml-2 px-2 py-0.5 bg-gray-200 rounded-full text-xs">{projects.length}</span>
          </button>
          <button
            onClick={() => handleTabChange("settings")}
            className={`px-8 py-4 border-b-4 transition-all ${
              activeTab === "settings"
                ? "border-black text-black bg-gray-50 font-semibold"
                : "border-transparent text-gray-500 hover:text-black hover:bg-gray-50"
            }`}
            style={{
              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
              fontSize: '16px',
              fontWeight: activeTab === "settings" ? 600 : 400,
              letterSpacing: '-0.01em'
            }}
          >
            Page Settings
          </button>
          <button
            onClick={() => handleTabChange("generator")}
            className={`px-8 py-4 border-b-4 transition-all flex items-center gap-2 ${
              activeTab === "generator"
                ? "border-black text-black bg-gray-50 font-semibold"
                : "border-transparent text-gray-500 hover:text-black hover:bg-gray-50"
            }`}
            style={{
              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
              fontSize: '16px',
              fontWeight: activeTab === "generator" ? 600 : 400,
              letterSpacing: '-0.01em'
            }}
          >
            <Sparkles size={17} />
            Case Study Generator
          </button>
        </div>

        {activeTab === "generator" && (
          <BrandCaseStudyGenerator
            embedded
            onCreateProject={onAddGeneratedProject}
            onProjectCreated={onViewPortfolio}
          />
        )}

        {/* Projects Tab */}
        {activeTab === "projects" && (
          <>
            <form
              onSubmit={handleHtmlProjectSubmit}
              className="mb-8 border-2 border-gray-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2
                    className="mb-2 flex items-center gap-2"
                    style={{
                      fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', system-ui, sans-serif",
                      fontSize: '22px',
                      lineHeight: 1.2,
                      fontWeight: 700,
                      letterSpacing: '-0.02em'
                    }}
                  >
                    <FileUp size={22} />
                    Add HTML Project
                  </h2>
                  <p className="max-w-2xl text-sm leading-relaxed text-gray-600">
                    Upload a local HTML project folder. Include an index.html file and its assets. The importer uploads the files to Firebase Storage, rewrites local asset links, and creates a Works project.
                  </p>
                </div>
                {htmlProjectForm.files.length > 0 && (
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                    {htmlProjectForm.files.length} files selected
                  </span>
                )}
              </div>

              <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="html-project-title" className="mb-2 block text-sm font-semibold">Project title *</Label>
                    <Input
                      id="html-project-title"
                      value={htmlProjectForm.title}
                      onChange={(event) => setHtmlProjectForm((current) => ({ ...current, title: event.target.value }))}
                      placeholder="Owlduet Design System"
                    />
                  </div>
                  <div>
                    <Label htmlFor="html-project-client" className="mb-2 block text-sm font-semibold">Client</Label>
                    <Input
                      id="html-project-client"
                      value={htmlProjectForm.client}
                      onChange={(event) => setHtmlProjectForm((current) => ({ ...current, client: event.target.value }))}
                      placeholder="Client name"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="html-project-description" className="mb-2 block text-sm font-semibold">Short description *</Label>
                    <Textarea
                      id="html-project-description"
                      value={htmlProjectForm.description}
                      onChange={(event) => setHtmlProjectForm((current) => ({ ...current, description: event.target.value }))}
                      placeholder="A short portfolio description for this HTML project."
                      rows={3}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="html-project-tags" className="mb-2 block text-sm font-semibold">Tags *</Label>
                    <Input
                      id="html-project-tags"
                      value={htmlProjectForm.tags}
                      onChange={(event) => setHtmlProjectForm((current) => ({ ...current, tags: event.target.value }))}
                      placeholder="Web Design, Design System, Product Design"
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 rounded-md border-2 border-dashed border-gray-300 bg-gray-50 p-5">
                  <div>
                    <Label htmlFor="html-project-files" className="mb-3 block text-sm font-semibold">HTML project folder *</Label>
                    <input
                      id="html-project-files"
                      type="file"
                      multiple
                      webkitdirectory=""
                      directory=""
                      onChange={handleHtmlProjectFilesChange}
                      className="block w-full cursor-pointer rounded-md border-2 border-gray-300 bg-white px-3 py-2 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-black file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
                    />
                    <p className="mt-3 text-xs leading-relaxed text-gray-500">
                      Choose the project folder, not only the HTML file. The folder must contain index.html.
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={isUploadingHtmlProject}
                    className="liquid-glass-button liquid-glass-button-primary w-fit rounded-full font-semibold text-white transition-all disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FileUp className="h-4 w-4" />
                    {isUploadingHtmlProject ? "Uploading..." : "Upload HTML Project"}
                  </button>
                </div>
              </div>
            </form>

            {/* Add Project Button */}
            <div className="mb-8 flex flex-wrap gap-3">
              <button
                onClick={() => setIsFormOpen(true)}
                className="liquid-glass-button liquid-glass-button-primary flex items-center gap-3 rounded-full px-8 py-4 text-white transition-all disabled:cursor-not-allowed disabled:opacity-40"
                disabled={isFormOpen}
                style={{
                  fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                  fontSize: '16px',
                  fontWeight: 600,
                  letterSpacing: '-0.01em'
                }}
              >
                <Plus size={20} strokeWidth={2.5} />
                Add New Project
              </button>
            </div>

            {/* Project Form */}
            {isFormOpen && (
              <motion.div
                ref={projectFormPanelRef}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-12"
              >
                <div className="border-2 border-gray-300 rounded-lg p-10 bg-white shadow-xl">
                  <div className="flex justify-between items-start mb-8 pb-6 border-b-2 border-gray-200">
                    <div>
                      <h2
                        className="mb-2"
                        style={{
                          fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', system-ui, sans-serif",
                          fontSize: '26px',
                          lineHeight: 1.2,
                          fontWeight: 700,
                          letterSpacing: '-0.02em'
                        }}
                      >
                        {editingProject ? "Edit Project" : "Create New Project"}
                      </h2>
                      <p style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '14px',
                        color: '#666',
                        letterSpacing: '-0.01em'
                      }}>
                        {editingProject ? "Update your project details and save when finished" : "Fill in all the required information for your new project"}
                      </p>
                    </div>
                    <button 
                      onClick={resetProjectForm}
                      className="p-2 hover:bg-gray-100 rounded-md transition-colors"
                      title="Close form"
                    >
                      <X size={24} />
                    </button>
                  </div>

                  <form id="project-form" onSubmit={handleProjectSubmit} className="space-y-10">
                    {/* SECTION: Basic Information */}
                    <div className="space-y-5">
                      <h3 style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '18px',
                        fontWeight: 600,
                        letterSpacing: '-0.01em',
                        color: '#000',
                        borderBottom: '2px solid #e5e7eb',
                        paddingBottom: '8px'
                      }}>
                        Basic Information
                      </h3>
                      
                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <Label htmlFor="title" className="text-sm font-semibold mb-2 block">Project Title *</Label>
                          <Input
                            id="title"
                            value={projectFormData.title}
                            onChange={(e) =>
                              setProjectFormData({ ...projectFormData, title: e.target.value })
                            }
                            placeholder="Enter project name"
                            className="text-base"
                            required
                          />
                        </div>

                        <div>
                          <Label htmlFor="client" className="text-sm font-semibold mb-2 block">Client / Company</Label>
                          <Input
                            id="client"
                            value={projectFormData.client}
                            onChange={(e) =>
                              setProjectFormData({ ...projectFormData, client: e.target.value })
                            }
                            placeholder="Client or brand name"
                            className="text-base"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="link" className="text-sm font-semibold mb-2 block">Project Link (Optional)</Label>
                        <Input
                          id="link"
                          value={projectFormData.link}
                          onChange={(e) =>
                            setProjectFormData({ ...projectFormData, link: e.target.value })
                          }
                          placeholder="https://project-url.com"
                          className="text-base"
                        />
                      </div>

                      <div>
                        <Label htmlFor="brandGuideUrl" className="text-sm font-semibold mb-2 block">Brand Guidelines Link (Optional)</Label>
                        <Input
                          id="brandGuideUrl"
                          value={projectFormData.brandGuideUrl}
                          onChange={(e) =>
                            setProjectFormData({ ...projectFormData, brandGuideUrl: e.target.value })
                          }
                          placeholder="Filled in by Brandkit's Publish to Italus"
                          className="text-base"
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <Label htmlFor="description" className="text-sm font-semibold mb-2 block">Short Description *</Label>
                          <Textarea
                            id="description"
                            value={projectFormData.description}
                            onChange={(e) =>
                              setProjectFormData({ ...projectFormData, description: e.target.value })
                            }
                            placeholder="Brief description for project card"
                            rows={3}
                            className="text-base"
                            required
                          />
                        </div>

                        <div>
                          <Label htmlFor="tags" className="text-sm font-semibold mb-2 block">Tags *</Label>
                          <Input
                            id="tags"
                            value={projectFormData.tags}
                            onChange={(e) =>
                              setProjectFormData({ ...projectFormData, tags: e.target.value })
                            }
                            placeholder="Brand Identity, UX/UI, Campaign"
                            className="text-base"
                            required
                          />
                          <p className="text-xs text-gray-500 mt-2">
                            Separate tags with commas
                          </p>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="detailedText" className="text-sm font-semibold mb-2 block">Detailed Description</Label>
                        <Textarea
                          id="detailedText"
                          value={projectFormData.detailedText}
                          onChange={(e) =>
                            setProjectFormData({ ...projectFormData, detailedText: e.target.value })
                          }
                          placeholder="Full project description for the detail page..."
                          rows={6}
                          className="text-base"
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          This text appears on the project detail page
                        </p>
                      </div>
                    </div>

                    {/* SECTION: Images & Media */}
                    <div className="space-y-5 pt-6 border-t-2 border-gray-200">
                      <h3 style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '18px',
                        fontWeight: 600,
                        letterSpacing: '-0.01em',
                        color: '#000',
                        borderBottom: '2px solid #e5e7eb',
                        paddingBottom: '8px'
                      }}>
                        Images & Media
                      </h3>

                      {/* Multi-Image Manager */}
                      <div>
                        <Label className="text-sm font-semibold mb-3 block">
                          Project Hero + Gallery Images (up to 10)
                          {projectFormData.images.length > 0 && (
                            <span className="ml-3 text-sm font-normal text-green-600 bg-green-50 px-3 py-1 rounded-full">
                              ✓ {projectFormData.images.length} image{projectFormData.images.length !== 1 ? 's' : ''} added
                            </span>
                          )}
                        </Label>
                        <ProjectImageManager
                          images={projectFormData.images}
                          onChange={(images) => {
                            console.log('🔄 [AdminDashboard] Images updated in form:', images);
                            setProjectFormData((current) => ({ ...current, images }));
                            console.log('✅ [AdminDashboard] State update called');
                          }}
                        />
                      </div>

                      <div>
                        <Label className="text-sm font-semibold mb-3 block">
                          Cover Image (Optional)
                        </Label>
                        <FirebaseImageUploader
                          value={projectFormData.previewImageUrl}
                          onChange={(previewImageUrl) =>
                            setProjectFormData((current) => ({ ...current, previewImageUrl }))
                          }
                          folder="projects"
                          previewClassName="aspect-[4/3] w-full max-w-sm"
                          previewObjectFit="cover"
                          previewAlt="Works grid preview"
                          disabled={isSavingProject}
                        />
                        <p className="mt-2 text-xs text-gray-500">
                          Use 4:3, 1600 × 1200 px (JPG or WebP), with the logo kept inside the middle half. Shown on the Works grid and as the hero of the project page; the project images all follow below it. Leave empty to use the first project image.
                        </p>
                      </div>

                      <div>
                        <Label className="text-sm font-semibold mb-3 block">
                          Hero Preview Video (Optional)
                        </Label>
                        <FirebaseVideoUploader
                          value={projectFormData.previewVideoUrl}
                          onChange={(previewVideoUrl) =>
                            setProjectFormData((current) => ({ ...current, previewVideoUrl }))
                          }
                          disabled={isSavingProject}
                        />
                        <p className="mt-2 text-xs text-gray-500">
                          Replaces the first image in the project page hero. After uploading media, click Save Changes so the live website gets the new URL.
                        </p>
                      </div>

                      {/* Mockup Manager */}
                      <div>
                        <Label className="text-sm font-semibold mb-3 block">
                          Mockups (Optional)
                          {projectFormData.mockups.length > 0 && (
                            <span className="ml-3 text-sm font-normal text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                              ✓ {projectFormData.mockups.length} mockup{projectFormData.mockups.length !== 1 ? 's' : ''} added
                            </span>
                          )}
                        </Label>
                        <MockupManager
                          mockups={projectFormData.mockups}
                          onChange={(mockups) => {
                            console.log('🔄 Mockups updated in form:', mockups);
                            setProjectFormData((current) => ({ ...current, mockups }));
                          }}
                        />
                      </div>
                    </div>

                    {/* SECTION: Design Elements */}
                    <div className="space-y-5 pt-6 border-t-2 border-gray-200">
                      <h3 style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '18px',
                        fontWeight: 600,
                        letterSpacing: '-0.01em',
                        color: '#000',
                        borderBottom: '2px solid #e5e7eb',
                        paddingBottom: '8px'
                      }}>
                        Design Elements
                      </h3>

                      {/* Color Palette Manager */}
                      <div>
                        <Label className="text-sm font-semibold mb-3 block">Color Palette</Label>
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-3">
                            {projectFormData.colors.map((color, index) => (
                              <div
                                key={index}
                                className="flex items-center gap-2 p-3 border-2 border-gray-200 rounded-lg bg-white hover:border-gray-300 transition-colors"
                              >
                                <div
                                  className="w-12 h-12 rounded-md border-2 border-gray-300 shadow-sm"
                                  style={{ backgroundColor: color }}
                                />
                                <Input
                                  type="text"
                                  value={color}
                                  onChange={(e) => {
                                    const newColors = [...projectFormData.colors];
                                    newColors[index] = e.target.value;
                                    setProjectFormData({ ...projectFormData, colors: newColors });
                                  }}
                                  placeholder="#000000"
                                  className="w-32 text-base"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const newColors = projectFormData.colors.filter((_, i) => i !== index);
                                    setProjectFormData({ ...projectFormData, colors: newColors });
                                  }}
                                  className="hover:bg-red-50 hover:text-red-600"
                                >
                                  <X size={18} />
                                </Button>
                              </div>
                            ))}
                          </div>
                          {projectFormData.colors.length < 10 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setProjectFormData({
                                  ...projectFormData,
                                  colors: [...projectFormData.colors, "#000000"],
                                });
                              }}
                              className="gap-2 border-2"
                            >
                              <Plus size={18} />
                              Add Color
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Logo Manager */}
                      <div>
                        <Label className="text-sm font-semibold mb-3 block">Logos (Optional)</Label>
                        <LogoManager
                          logos={projectFormData.logos}
                          onChange={(logos) =>
                            setProjectFormData((current) => ({ ...current, logos }))
                          }
                        />
                      </div>

                      {/* Typography Manager */}
                      <div>
                        <Label className="text-sm font-semibold mb-3 block">Typography (Optional)</Label>
                        <TypographyManager
                          typography={projectFormData.typography}
                          onChange={(typography) =>
                            setProjectFormData((current) => ({ ...current, typography }))
                          }
                        />
                      </div>

                      {/* Motion Manager */}
                      <div>
                        <Label className="text-sm font-semibold mb-3 block">Motion (Optional)</Label>
                        <MotionManager
                          motion={projectFormData.motion}
                          onChange={(motion) =>
                            setProjectFormData((current) => ({ ...current, motion }))
                          }
                        />
                      </div>
                    </div>

                    {/* SECTION: Case Study */}
                    <div className="space-y-5 pt-6 border-t-2 border-gray-200">
                      <h3 style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '18px',
                        fontWeight: 600,
                        letterSpacing: '-0.01em',
                        color: '#000',
                        borderBottom: '2px solid #e5e7eb',
                        paddingBottom: '8px'
                      }}>
                        Case Study (Optional)
                      </h3>

                      <CaseStudyManager
                        caseStudy={projectFormData.caseStudy}
                        onChange={(caseStudy) =>
                          setProjectFormData((current) => ({ ...current, caseStudy }))
                        }
                      />
                    </div>

                    {/* SECTION: Display Settings */}
                    <div className="space-y-5 pt-6 border-t-2 border-gray-200">
                      <h3 style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '18px',
                        fontWeight: 600,
                        letterSpacing: '-0.01em',
                        color: '#000',
                        borderBottom: '2px solid #e5e7eb',
                        paddingBottom: '8px'
                      }}>
                        Display Settings
                      </h3>

                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <Label htmlFor="gridSize" className="text-sm font-semibold mb-2 block">Tile Size on Works</Label>
                          <select
                            id="gridSize"
                            value={projectFormData.gridSize}
                            onChange={(e) =>
                              setProjectFormData({ ...projectFormData, gridSize: e.target.value as "small" | "medium" | "large" })
                            }
                            className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-md focus:outline-none focus:border-black transition-colors text-base"
                            style={{
                              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif"
                            }}
                          >
                            <option value="small">Small</option>
                            <option value="medium">Medium</option>
                            <option value="large">Large</option>
                          </select>
                          <p className="mt-2 text-xs text-gray-500">
                            Controls whether this project appears as a small, medium, or big tile. Visuals stay HD 16:9.
                          </p>
                        </div>

                        <div>
                          <Label htmlFor="imageFit" className="text-sm font-semibold mb-2 block">Image Fit</Label>
                          <select
                            id="imageFit"
                            value={projectFormData.imageFit}
                            onChange={(e) =>
                              setProjectFormData({ ...projectFormData, imageFit: e.target.value as "cover" | "contain" | "cover-top" | "cover-center" | "cover-bottom" })
                            }
                            className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-md focus:outline-none focus:border-black transition-colors text-base"
                            style={{
                              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif"
                            }}
                          >
                            <option value="cover">Cover</option>
                            <option value="contain">Contain</option>
                            <option value="cover-top">Cover Top</option>
                            <option value="cover-center">Cover Center</option>
                            <option value="cover-bottom">Cover Bottom</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Form Actions */}
                    <div className="flex flex-wrap gap-3 border-t-2 border-gray-200 pt-8 sm:gap-4">
                      <button 
                        type="submit"
                        disabled={isSavingProject}
                        className="liquid-glass-button liquid-glass-button-primary rounded-full px-10 py-4 font-semibold text-white transition-all"
                        style={{
                          fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                          fontSize: '16px',
                          letterSpacing: '-0.01em'
                        }}
                      >
                        {isSavingProject
                          ? "Saving..."
                          : editingProject
                          ? "Save Changes"
                          : "Create Project"}
                      </button>
                      {editingProject && (
                        <p className="flex max-w-sm items-center text-sm leading-relaxed text-gray-500">
                          Uploaded images appear on the public website after this save completes.
                        </p>
                      )}
                      <button 
                        type="button"
                        onClick={resetProjectForm}
                        className="liquid-glass-button liquid-glass-button-dark rounded-full px-10 py-4 font-medium transition-all"
                        style={{
                          fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                          fontSize: '16px',
                          letterSpacing: '-0.01em'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>

                  {/* Sticky Floating Save Button */}
                  <div className="fixed bottom-4 left-4 right-4 z-50 flex justify-end gap-2 sm:bottom-8 sm:left-auto sm:right-8 sm:gap-3">
                    <button 
                      type="button"
                      onClick={resetProjectForm}
                      className="liquid-glass-button liquid-glass-button-dark rounded-full px-6 py-3.5 font-medium transition-all"
                      style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '15px',
                        letterSpacing: '-0.01em'
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      form="project-form"
                      disabled={isSavingProject}
                      className="liquid-glass-button liquid-glass-button-primary flex items-center gap-3 rounded-full px-8 py-3.5 font-semibold text-white transition-all"
                      style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '15px',
                        letterSpacing: '-0.01em'
                      }}
                    >
                      <Save className="w-5 h-5" />
                      {isSavingProject
                        ? "Saving..."
                        : editingProject
                        ? "Save Changes"
                        : "Save Project"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Projects List */}
            <div>
              <h2 
                className="mb-6"
                style={{
                  fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', system-ui, sans-serif",
                  fontSize: '22px',
                  lineHeight: 1.3,
                  fontWeight: 700,
                  letterSpacing: '-0.02em'
                }}
              >
                Your Projects <span className="text-gray-400 font-normal">({projects.length})</span>
              </h2>
              {typeof firebaseProjectCount === "number" && firebaseProjectCount !== projects.length && (
                <p className="mb-5 rounded-md border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                  Showing {projects.length} public projects, including {projects.length - firebaseProjectCount} imported portfolio projects.
                </p>
              )}
              <p className="mb-5 text-sm text-gray-500">
                Drag project cards to reorder the Works grid. The new order saves automatically.
                {isSavingOrder && <span className="ml-2 text-blue-600">Saving order...</span>}
              </p>

              {projects.length > 0 && (() => {
                const counts = new Map<string, number>();
                projects.forEach((project) => projectTopics(project).forEach((topic) => counts.set(topic, (counts.get(topic) || 0) + 1)));
                const topics = [{ id: "all" as const, label: "All", count: projects.length }, ...WORK_TOPICS.map((topic) => ({ id: topic.id, label: topic.label, count: counts.get(topic.id) || 0 }))].filter((topic) => topic.count > 0);
                return (
                  <div className="mb-6 flex flex-col gap-3 border-y border-gray-200 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-[15px]" role="group" aria-label="Filter projects by topic">
                      {topics.map((topic) => (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => setAdminTopic(topic.id)}
                          aria-pressed={adminTopic === topic.id}
                          className={adminTopic === topic.id ? "font-bold text-black underline underline-offset-[6px]" : "text-gray-500 hover:text-black"}
                        >
                          {topic.label} <span className="text-[13px] font-normal text-gray-400">{topic.count}</span>
                        </button>
                      ))}
                    </div>
                    <input
                      type="search"
                      value={adminSearch}
                      onChange={(event) => setAdminSearch(event.target.value)}
                      placeholder="Search title or client"
                      aria-label="Search projects"
                      className="w-full rounded-md border-2 border-gray-200 px-3 py-2 text-[15px] sm:w-64"
                    />
                  </div>
                );
              })()}

              {projects.length === 0 ? (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-16 text-center bg-white">
                  <p style={{
                    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                    fontSize: '16px',
                    color: '#999',
                    marginBottom: '16px'
                  }}>
                    No projects yet
                  </p>
                  <p style={{
                    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                    fontSize: '14px',
                    color: '#aaa'
                  }}>
                    Click "Add New Project" to create your first project
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
	                  {projects
                    .filter((project) => adminTopic === "all" || projectTopics(project).includes(adminTopic))
                    .filter((project) => {
                      const query = adminSearch.trim().toLowerCase();
                      return !query || `${project.title} ${project.client || ""} ${(Array.isArray(project.tags) ? project.tags : []).join(" ")}`.toLowerCase().includes(query);
                    })
                    .map((project, index) => (
	                    <motion.div
	                      key={project.id}
                        draggable={!isSavingOrder}
                        onDragStart={(event) => {
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", project.id);
                          setDraggedProjectId(project.id);
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          event.dataTransfer.dropEffect = "move";
                          setDragOverProjectId(project.id);
                        }}
                        onDragLeave={() => {
                          setDragOverProjectId((current) => (current === project.id ? null : current));
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          void handleProjectDrop(project.id);
                        }}
                        onDragEnd={() => {
                          setDraggedProjectId(null);
                          setDragOverProjectId(null);
                        }}
	                      initial={{ opacity: 0, scale: 0.95 }}
	                      animate={{ opacity: 1, scale: 1 }}
	                      transition={{ duration: 0.3 }}
                        className={draggedProjectId === project.id ? "opacity-50" : ""}
	                    >
	                      <div className={`border-2 rounded-lg overflow-hidden hover:shadow-lg transition-all bg-white ${
                          dragOverProjectId === project.id && draggedProjectId !== project.id
                            ? "border-blue-400 shadow-lg"
                            : "border-gray-200 hover:border-gray-300"
                        }`}>
	                        <div className="aspect-video bg-white overflow-hidden">
	                          {renderProjectPreview(project)}
	                        </div>
	                        <div className="p-5">
                            <div className="mb-2 flex items-start gap-3">
                              <div
                                className="mt-0.5 flex h-8 w-8 shrink-0 cursor-grab items-center justify-center rounded-md border border-gray-200 text-gray-400 active:cursor-grabbing"
                                title="Drag to reorder"
                              >
                                <GripVertical size={16} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-gray-400">
                                  #{index + 1}
                                </p>
                                <h3 
                                  className="mb-2"
                                  style={{
                                    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                                    fontSize: '17px',
                                    fontWeight: 600,
                                    letterSpacing: '-0.01em'
                                  }}
                                >
                                  {project.title}
                                </h3>
                              </div>
                            </div>
                          <p 
                            className="mb-4 line-clamp-2"
                            style={{
                              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                              fontSize: '14px',
                              color: '#666',
                              lineHeight: 1.5
                            }}
                          >
                            {project.description}
                          </p>
                          <div className="flex flex-wrap gap-2 mb-4">
                            {project.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${getProjectTagClassName(tag)}`}
                                style={{
                                  ...getProjectTagStyle(tag),
                                  fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif"
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => onPreviewProject(project)}
                              className="liquid-glass-button liquid-glass-button-dark flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 font-medium transition-all"
                              style={{
                                fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                                fontSize: '14px'
                              }}
                            >
                              <Eye size={16} />
                              Preview
                            </button>
                            <button
                              onClick={() => handleEditProject(project)}
                              className="liquid-glass-button liquid-glass-button-dark flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 font-medium transition-all"
                              style={{
                                fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                                fontSize: '14px'
                              }}
                            >
                              <Pencil size={16} />
                              Edit
                            </button>
	                            <button
	                              onClick={() => handleDeleteClick(project)}
	                              disabled={deletingProjectIds.has(project.id)}
	                              className="px-4 py-2.5 border-2 border-red-200 text-red-600 hover:border-red-600 hover:bg-red-600 hover:text-white transition-all flex items-center gap-2 rounded-md disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-red-600"
                              style={{
                                fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                                fontSize: '14px'
                              }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <>
            <div className="border-2 border-gray-300 rounded-lg p-10 max-w-4xl bg-white shadow-lg">
              <div className="mb-8">
                <h2 
                  className="mb-3"
                  style={{
                    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', system-ui, sans-serif",
                    fontSize: '26px',
                    lineHeight: 1.2,
                    fontWeight: 700,
                    letterSpacing: '-0.02em'
                  }}
                >
                  Page Settings
                </h2>
                <p 
                  style={{
                    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                    fontSize: '15px',
                    color: '#666',
                    letterSpacing: '-0.01em'
                  }}
                >
                  Customize your portfolio's appearance, content, and branding.
                </p>
              </div>
              
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                }}
                className="space-y-10"
              >
                {/* Hero Section */}
                <div className="pb-8 border-b-2 border-gray-200">
                  <h3 
                    className="mb-5"
                    style={{
                      fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                      fontSize: '18px',
                      fontWeight: 600,
                      letterSpacing: '-0.01em'
                    }}
                  >
                    Hero Section
                  </h3>

                  {/* Hero Preview */}
                  <div className="mb-6">
                    <Label className="mb-3 block text-sm font-semibold">Live Preview</Label>
                    <div 
                      className="relative border-2 border-gray-300 rounded-lg overflow-hidden"
                      style={{
                        minHeight: '300px',
                        backgroundColor: pageSettings.heroBackgroundImage ? 'transparent' : '#f9fafb'
                      }}
                    >
                      {/* Background Image */}
                      {pageSettings.heroBackgroundImage && (
                        <div className="absolute inset-0">
                          <ImageWithFallback
                            src={pageSettings.heroBackgroundImage}
                            alt="Hero background preview"
                            className="w-full h-full object-cover"
                          />
                          {/* Overlay for better text readability */}
                          <div className="absolute inset-0 bg-black/20"></div>
                        </div>
                      )}
                      
                      {/* Hero Content Preview */}
                      <div className="relative z-10 flex flex-col items-center justify-center min-h-[300px] p-8 text-center">
                        {/* Preview shows background image only */}
                      </div>
                      
                      {/* Preview Label */}
                      <div className="absolute top-3 left-3 bg-black/70 text-white px-3 py-1.5 rounded-md text-xs font-medium">
                        Preview (scaled)
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      This preview shows how your hero section will appear on the live site
                    </p>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <Label htmlFor="hero-title" className="text-sm font-semibold mb-2 block">Hero Title</Label>
                      <Input
                        id="hero-title"
                        value={pageSettings.heroTitle}
                        onChange={(e) =>
                          onUpdatePageSettings({ ...pageSettings, heroTitle: e.target.value })
                        }
                        placeholder="ITALUS"
                        className="text-base"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="hero-font-size" className="text-sm font-semibold mb-2 block">Hero Title Font Size</Label>
                      <Input
                        id="hero-font-size"
                        value={pageSettings.heroTitleFontSize}
                        onChange={(e) =>
                          onUpdatePageSettings({ ...pageSettings, heroTitleFontSize: e.target.value })
                        }
                        placeholder="204px"
                        className="text-base"
                        required
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        Enter size with units (e.g., 204px, 12rem, 5vw)
                      </p>
                    </div>

                    <div>
                      <Label className="text-sm font-semibold mb-2 block">Hero Background Image</Label>
                      <HeroImageManager
                        imageUrl={pageSettings.heroBackgroundImage}
                        onChange={(url) =>
                          onUpdatePageSettings({ ...pageSettings, heroBackgroundImage: url })
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="hero-quote" className="text-sm font-semibold mb-2 block">Hero Quote</Label>
                      <Textarea
                        id="hero-quote"
                        value={pageSettings.heroQuote || ''}
                        onChange={(e) =>
                          onUpdatePageSettings({ ...pageSettings, heroQuote: e.target.value })
                        }
                        placeholder="Your inspiring quote here..."
                        rows={6}
                        className="text-base"
                      />
                    </div>

                    <div className="rounded-xl border-2 border-gray-200 bg-white p-4 sm:p-5">
                      <div className="mb-5">
                        <Label className="text-sm font-semibold">Hero Stats</Label>
                        <p className="mt-1 text-xs leading-relaxed text-gray-500">
                          These four items appear directly under the hero image.
                        </p>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        {Array.from({ length: 4 }, (_, index) => {
                          const stat = pageSettings.heroStats?.[index] || DEFAULT_HERO_STATS[index];

                          return (
                            <div key={`hero-stat-${index}`} className="space-y-3 rounded-lg border border-gray-200 p-4">
                              <Label htmlFor={`hero-stat-value-${index}`} className="text-xs font-semibold text-gray-600">
                                Stat {index + 1} number
                              </Label>
                              <Input
                                id={`hero-stat-value-${index}`}
                                value={stat.value}
                                onChange={(e) => updateHeroStat(index, "value", e.target.value)}
                                placeholder="10+ years"
                                className="text-base"
                              />

                              <Label htmlFor={`hero-stat-label-${index}`} className="text-xs font-semibold text-gray-600">
                                Stat {index + 1} description
                              </Label>
                              <Textarea
                                id={`hero-stat-label-${index}`}
                                value={stat.label}
                                onChange={(e) => updateHeroStat(index, "label", e.target.value)}
                                placeholder="Short description"
                                rows={3}
                                className="text-base"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section Settings */}
                <div className="pb-8 border-b-2 border-gray-200">
                  <h3 
                    className="mb-5"
                    style={{
                      fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                      fontSize: '18px',
                      fontWeight: 600,
                      letterSpacing: '-0.01em'
                    }}
                  >
                    Section Settings
                  </h3>
                  <div className="space-y-5">
                    <div>
                      <Label htmlFor="work-title" className="text-sm font-semibold mb-2 block">Work Section Title</Label>
                      <Input
                        id="work-title"
                        value={pageSettings.workSectionTitle}
                        onChange={(e) =>
                          onUpdatePageSettings({ ...pageSettings, workSectionTitle: e.target.value })
                        }
                        placeholder="Selected Work"
                        className="text-base"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Custom Sections */}
                <div className="pb-8 border-b-2 border-gray-200">
                  <div className="flex items-center justify-between mb-5">
                    <h3 
                      style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '18px',
                        fontWeight: 600,
                        letterSpacing: '-0.01em'
                      }}
                    >
                      Custom Sections
                    </h3>
                    <Button
                      type="button"
                      onClick={() => {
                        const newSection = {
                          id: Date.now().toString(),
                          title: 'New Section',
                          description: 'Section description',
                          order: (pageSettings.customSections || []).length,
                        };
                        onUpdatePageSettings({
                          ...pageSettings,
                          customSections: [...(pageSettings.customSections || []), newSection],
                        });
                      }}
                      size="sm"
                      className="gap-2 border-2 font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      Add Section
                    </Button>
                  </div>
                  
                  {(!pageSettings.customSections || pageSettings.customSections.length === 0) ? (
                    <p className="text-sm text-gray-500 italic py-6 text-center border-2 border-dashed border-gray-200 rounded-lg">
                      No custom sections yet. Click "Add Section" to create one.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {pageSettings.customSections
                        .sort((a, b) => a.order - b.order)
                        .map((section, index) => (
                        <Card key={section.id} className="p-5 border-2">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <Label className="text-sm font-semibold">Section {index + 1}</Label>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  onUpdatePageSettings({
                                    ...pageSettings,
                                    customSections: pageSettings.customSections?.filter(
                                      (s) => s.id !== section.id
                                    ),
                                  });
                                }}
                                className="hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                            <div>
                              <Label htmlFor={`section-title-${section.id}`} className="text-sm font-semibold mb-2 block">Title</Label>
                              <Input
                                id={`section-title-${section.id}`}
                                value={section.title}
                                onChange={(e) => {
                                  onUpdatePageSettings({
                                    ...pageSettings,
                                    customSections: pageSettings.customSections?.map((s) =>
                                      s.id === section.id ? { ...s, title: e.target.value } : s
                                    ),
                                  });
                                }}
                                placeholder="Section Title"
                                className="text-base"
                              />
                            </div>
                            <div>
                              <Label htmlFor={`section-desc-${section.id}`} className="text-sm font-semibold mb-2 block">Description</Label>
                              <Textarea
                                id={`section-desc-${section.id}`}
                                value={section.description}
                                onChange={(e) => {
                                  onUpdatePageSettings({
                                    ...pageSettings,
                                    customSections: pageSettings.customSections?.map((s) =>
                                      s.id === section.id ? { ...s, description: e.target.value } : s
                                    ),
                                  });
                                }}
                                placeholder="Section description..."
                                rows={3}
                                className="text-base"
                              />
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>

                {/* Color Settings */}
                <div className="pb-8 border-b-2 border-gray-200">
                  <h3 
                    className="mb-5"
                    style={{
                      fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                      fontSize: '18px',
                      fontWeight: 600,
                      letterSpacing: '-0.01em'
                    }}
                  >
                    Color Settings
                  </h3>
                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <Label htmlFor="bg-color" className="text-sm font-semibold mb-2 block">Background Color</Label>
                      <div className="flex gap-3">
                        <Input
                          id="bg-color"
                          type="color"
                          value={pageSettings.backgroundColor}
                          onChange={(e) =>
                            onUpdatePageSettings({ ...pageSettings, backgroundColor: e.target.value })
                          }
                          className="w-20 h-12 cursor-pointer"
                        />
                        <Input
                          value={pageSettings.backgroundColor}
                          onChange={(e) =>
                            onUpdatePageSettings({ ...pageSettings, backgroundColor: e.target.value })
                          }
                          placeholder="#ffffff"
                          className="text-base"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="text-color" className="text-sm font-semibold mb-2 block">Text Color</Label>
                      <div className="flex gap-3">
                        <Input
                          id="text-color"
                          type="color"
                          value={pageSettings.textColor}
                          onChange={(e) =>
                            onUpdatePageSettings({ ...pageSettings, textColor: e.target.value })
                          }
                          className="w-20 h-12 cursor-pointer"
                        />
                        <Input
                          value={pageSettings.textColor}
                          onChange={(e) =>
                            onUpdatePageSettings({ ...pageSettings, textColor: e.target.value })
                          }
                          placeholder="#000000"
                          className="text-base"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="accent-color" className="text-sm font-semibold mb-2 block">Accent Color</Label>
                      <div className="flex gap-3">
                        <Input
                          id="accent-color"
                          type="color"
                          value={pageSettings.accentColor}
                          onChange={(e) =>
                            onUpdatePageSettings({ ...pageSettings, accentColor: e.target.value })
                          }
                          className="w-20 h-12 cursor-pointer"
                        />
                        <Input
                          value={pageSettings.accentColor}
                          onChange={(e) =>
                            onUpdatePageSettings({ ...pageSettings, accentColor: e.target.value })
                          }
                          placeholder="#000000"
                          className="text-base"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="section-bg-color" className="text-sm font-semibold mb-2 block">Section Background Color</Label>
                      <div className="flex gap-3">
                        <Input
                          id="section-bg-color"
                          type="color"
                          value={pageSettings.sectionBackgroundColor}
                          onChange={(e) =>
                            onUpdatePageSettings({ ...pageSettings, sectionBackgroundColor: e.target.value })
                          }
                          className="w-20 h-12 cursor-pointer"
                        />
                        <Input
                          value={pageSettings.sectionBackgroundColor}
                          onChange={(e) =>
                            onUpdatePageSettings({ ...pageSettings, sectionBackgroundColor: e.target.value })
                          }
                          placeholder="#f9fafb"
                          className="text-base"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Settings */}
                <div className="pb-8 border-b-2 border-gray-200">
                  <h3 
                    className="mb-5"
                    style={{
                      fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                      fontSize: '18px',
                      fontWeight: 600,
                      letterSpacing: '-0.01em'
                    }}
                  >
                    Footer Settings
                  </h3>
                  <div>
                    <Label htmlFor="footer-location" className="text-sm font-semibold mb-2 block">Footer Location Text</Label>
                    <Input
                      id="footer-location"
                      value={pageSettings.footerLocation}
                      onChange={(e) =>
                        onUpdatePageSettings({ ...pageSettings, footerLocation: e.target.value })
                      }
                      placeholder="Made in Israel, USA, Italy, Portugal & Germany"
                      className="text-base"
                      required
                    />
                  </div>
                </div>

                {/* CV Upload Section */}
                <div className="pb-8">
                  <h3 
                    className="mb-5"
                    style={{
                      fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                      fontSize: '18px',
                      fontWeight: 600,
                      letterSpacing: '-0.01em'
                    }}
                  >
                    CV Upload
                  </h3>
                  <CVUploader
                    currentCvUrl={pageSettings.cvUrl}
                    onUpload={(url) => onUpdatePageSettings({ ...pageSettings, cvUrl: url })}
                  />
                </div>

                <div className="pt-6 border-t-2 border-gray-200">
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-5">
                    <p 
                      style={{
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
                        fontSize: '14px',
                        color: '#1e40af',
                        fontWeight: 500
                      }}
                    >
                      💡 <strong>Auto-save enabled:</strong> All changes are saved automatically as you type!
                    </p>
                  </div>
                </div>
              </form>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

export default AdminDashboard;
