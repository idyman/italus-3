import { motion } from "motion/react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { normalizeProjectLink } from "../../lib/projectLinks";
import { IPhoneMockup } from "./iPhoneMockup";
import { ArrowLeft, ExternalLink, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import type { Project } from "../App";
import { projectPath } from "../../lib/routes";
import { displayTitle, projectTitle } from "../../lib/projectDisplay";
import { ProjectGallery, useImageRatios } from "./ProjectGallery";

// Shared motion curve — matches the site-wide ease used in App.tsx and PortfolioPage.
const EASE_OUT = [0.22, 0.61, 0.36, 1] as const;

const sectionFadeIn = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: EASE_OUT },
} as const;

interface ProjectDetailPageProps {
  project: Project;
  onBack: () => void;
  onNavigate?: (direction: "prev" | "next") => void;
  onContactClick?: () => void;
  nextProject?: Project;
}

export function ProjectDetailPage({ project, onBack, onNavigate, onContactClick, nextProject }: ProjectDetailPageProps) {
  const [fullscreenIndex, setFullscreenIndex] = useState<number | null>(null);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const heroLogo = project.logos?.find((logo) => logo.url);
  const projectTags = Array.isArray(project.tags)
    ? project.tags
    : typeof project.tags === "string"
      ? project.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
      : [];

  // Create combined array of all images
  const allImages = [
    ...(project.images || []).map(img => ({ url: img.url, type: 'project' as const })),
    ...(project.mockups || []).map(mockup => ({ url: mockup.imageUrl, type: 'mockup' as const, caption: mockup.title }))
  ];

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (fullscreenIndex === null) return;

      if (e.key === 'Escape') {
        setFullscreenIndex(null);
      } else if (e.key === 'ArrowLeft') {
        handlePrevImage();
      } else if (e.key === 'ArrowRight') {
        handleNextImage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullscreenIndex]);

  // Handle touch gestures for mobile
  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      handleNextImage();
    } else if (isRightSwipe) {
      handlePrevImage();
    }
  };

  const handlePrevImage = () => {
    if (fullscreenIndex === null) return;
    setFullscreenIndex(fullscreenIndex > 0 ? fullscreenIndex - 1 : allImages.length - 1);
  };

  const handleNextImage = () => {
    if (fullscreenIndex === null) return;
    setFullscreenIndex(fullscreenIndex < allImages.length - 1 ? fullscreenIndex + 1 : 0);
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

  const getHeroImageClassName = (imageFit?: string) => {
    if (imageFit === "cover") return "w-full h-full object-cover object-center";
    if (imageFit === "cover-top") return "w-full h-full object-cover object-top";
    if (imageFit === "cover-center") return "w-full h-full object-cover object-center";
    if (imageFit === "cover-bottom") return "w-full h-full object-cover object-bottom";
    return "w-full h-full object-contain object-center";
  };

  const caseStudySections = project.caseStudy
    ? [
        ["Context", project.caseStudy.context],
        ["Challenge", project.caseStudy.challenge],
        [project.caseStudy.strategyTitle || "Strategy", project.caseStudy.strategyDescription],
        ["Deliverables", project.caseStudy.deliverables],
        ["Role", project.caseStudy.role],
        ["Responsibilities", project.caseStudy.responsibilities],
        ["Results", project.caseStudy.resultsIntro],
        ["Source", project.caseStudy.source],
      ].filter(([, value]) => typeof value === "string" && value.trim())
    : [];
  const projectUrl = normalizeProjectLink(project.link);

  const title = projectTitle(project);
  const rawClient = project.client || project.caseStudy?.client || "";
  const client = /^https?:\/\//i.test(rawClient)
    ? displayTitle(rawClient.replace(/^https?:\/\/(www\.)?/i, "").split(/[./]/)[0].replace(/-/g, " "))
    : displayTitle(rawClient);
  // A cover (4:3, the Works grid preview) leads the page when set; then every project image follows
  const coverUrl = !project.previewVideoUrl ? project.previewImageUrl : undefined;
  const galleryImages = (project.images || []).slice(coverUrl ? 0 : 1).filter((image) => image?.url);
  // The hero always fills the screen; the gallery below shows every image uncropped
  const heroUrl = project.images?.[0]?.url;
  const heroRatios = useImageRatios(heroUrl ? [heroUrl] : []);
  const heroRatio = heroUrl ? heroRatios[heroUrl] : undefined;
  const screenRatio = typeof window !== "undefined" ? window.innerWidth / Math.max(1, window.innerHeight - 56) : 16 / 9;
  // Fill the screen when the image is close to screen proportions; otherwise show it whole
  const heroIsContain = !!heroRatio && Math.abs(heroRatio - screenRatio) / screenRatio > 0.35;
  // Archived posts carry a block of import notes ("Client: …", "Original post: …"); the facts already sit in the label column
  const storyText = (project.detailedText || "")
    .split("\n")
    .filter((line) => !/^(client|role|focus areas?|source category|archived from|original post)\b/i.test(line.trim()))
    .join("\n")
    .trim();
  const nextTitle = nextProject ? projectTitle(nextProject) : "";
  const nextHero = nextProject?.images?.find((image) => image?.url)?.url || nextProject?.mockups?.[0]?.imageUrl;
  const meta = [
    ["Client", client],
    ["Role", project.caseStudy?.role || projectTags.slice(0, 2).join(", ")],
    ["Focus", projectTags.slice(0, 4).join(", ")],
    ["Timeframe", project.caseStudy?.timeframe || ""],
  ].filter(([, value]) => value && value !== title);
  const sectionHeading = (text: string) => (
    <p className="idy-label pt-1 md:pt-2">{text}</p>
  );

  return (
    <div className="idy min-h-screen bg-white">
      <div className="idy-progress" aria-hidden="true" />

      {/* Top bar: plain text links on white */}
      <header className="sticky top-0 z-30 border-b border-dotted border-[var(--idy-mid)] bg-white">
        <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <button type="button" onClick={onBack} className="idy-link items-center gap-2 text-[19px] font-semibold sm:text-[21px]">
            <ArrowLeft size={20} strokeWidth={2.25} aria-hidden="true" />
            All work
          </button>
          <p className="hidden truncate text-[13px] text-[var(--idy-mid)] sm:block">{title}</p>
          {projectUrl || project.brandGuideUrl ? (
            <span className="flex items-center gap-5">
              {project.brandGuideUrl && (
                <a href={project.brandGuideUrl} target="_blank" rel="noopener noreferrer" className="idy-link text-[15px]">
                  Brand guidelines
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
              {projectUrl && (
                <a href={projectUrl} target="_blank" rel="noopener noreferrer" className="idy-link text-[15px]">
                  Open project
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </span>
          ) : (
            <span className="w-16" aria-hidden="true" />
          )}
        </div>
      </header>

      {/* Hero: the cover when set. Full screen from sm up; on phones it keeps its 4:3 shape, never cropped */}
      {coverUrl ? (
        <div className="idy-frame aspect-[4/3] w-full sm:aspect-auto sm:h-[calc(100svh-4rem)]">
          <motion.img
            src={coverUrl}
            alt={title}
            initial={{ scale: 1.06, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.1, ease: EASE_OUT }}
            className="!object-cover object-center"
            loading="eager"
            fetchPriority="high"
          />
        </div>
      ) : null}

      {/* Hero: first image fills the screen */}
      {!coverUrl && (project.previewVideoUrl || project.images?.[0]?.url || heroLogo) && (
        <div
          style={heroIsContain && heroRatio ? { aspectRatio: String(heroRatio), maxHeight: "calc(100svh - 4rem)" } : undefined}
          className={`idy-frame w-full ${heroIsContain ? "bg-[var(--idy-band)]" : "h-[calc(100svh-4rem)]"} ${
            !project.previewVideoUrl && project.images?.length ? "cursor-zoom-in" : ""
          }`}
          onClick={() => {
            if (!project.previewVideoUrl && project.images?.length) setFullscreenIndex(0);
          }}
        >
          {project.previewVideoUrl ? (
            <video
              src={project.previewVideoUrl}
              poster={project.images?.[0]?.url}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              controls
              aria-label={`${title} film`}
              className={heroIsContain ? "!object-contain" : ""}
            />
          ) : project.images?.[0]?.url ? (
            <motion.img
              src={project.images[0].url}
              alt={project.images[0].description || title}
              initial={{ scale: 1.06, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.1, ease: EASE_OUT }}
              className={heroIsContain ? "!object-contain" : project.imageFit === "cover-top" ? "object-top" : project.imageFit === "cover-bottom" ? "object-bottom" : "object-center"}
              loading="eager"
              fetchPriority="high"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-white px-8">
              <ImageWithFallback
                src={heroLogo?.url}
                alt={heroLogo?.description || `${title} logo`}
                className="max-h-40 max-w-[60%] object-contain"
                loading="eager"
              />
            </div>
          )}
        </div>
      )}

      {/* Intro: labels in a narrow column, one idea beside them */}
      <section className="px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="idy-cols">
          <dl className="m-0 order-2 grid content-start gap-y-3 border-t border-dotted border-[var(--idy-mid)] pt-4 text-[13px] leading-5 md:order-1 md:border-0 md:pt-3 md:text-right">
            {meta.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[var(--idy-mid)]">{label}</dt>
                <dd className="m-0">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="order-1 md:order-2">
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.15 }}
              className="mb-8 font-bold"
              style={{ fontSize: "clamp(40px, 5.6vw, 88px)", lineHeight: 0.98, letterSpacing: "-0.03em", textWrap: "balance" }}
            >
              {title}
            </motion.h1>
            {project.description && (
              <p className="max-w-[38ch] text-[clamp(20px,2.2vw,28px)] leading-[1.35]" style={{ textWrap: "pretty" }}>
                {project.description}
              </p>
            )}
            {storyText && storyText !== project.description && (
              <p className="mt-8 max-w-[62ch] whitespace-pre-wrap text-[16px] leading-7">{storyText}</p>
            )}
          </div>
        </div>
      </section>

      {/* The work: rows fitted to the screen, nothing cropped */}
      {galleryImages.length > 0 && (
        <section aria-label="Project images">
          <ProjectGallery images={galleryImages} title={title} firstIndex={coverUrl ? 0 : 1} onOpen={setFullscreenIndex} />
        </section>
      )}

      {/* Films */}
      {project.motion && project.motion.some((item) => item.url) && (
        <section className="mt-2 grid gap-2 sm:mt-3 sm:gap-3" aria-label="Films">
          {project.motion.filter((item) => item.url).map((item, index) => (
            <figure key={item.url + index} className="m-0">
              <div className="idy-frame idy-reveal aspect-video w-full bg-[var(--idy-ink)]">
                {item.url.includes("figma.com") ? (
                  <iframe src={item.url} className="h-full w-full" allowFullScreen title={`${title} film ${index + 1}`} />
                ) : item.type === "gif" ? (
                  <img src={item.url} alt={item.description || `${title} animation`} className="!object-contain" />
                ) : (
                  <video src={item.url} controls playsInline preload="metadata" className="!object-contain" />
                )}
              </div>
              {item.description && (
                <figcaption className="idy-cols px-5 pt-3 sm:px-8 lg:px-12">
                  <span />
                  <span className="text-[13px] text-[var(--idy-mid)]">{item.description}</span>
                </figcaption>
              )}
            </figure>
          ))}
        </section>
      )}

      {/* Colour */}
      {project.colors && project.colors.length > 0 && (
        <section className="mt-2 grid grid-cols-2 sm:mt-3 md:grid-cols-4" aria-label="Colours">
          {project.colors.slice(0, 8).map((color, index) => {
            const dark = /^#?([0-9a-f]{6})$/i.test(color.replace("#", ""))
              ? (() => {
                  const hex = color.replace("#", "");
                  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
                  return 0.299 * r + 0.587 * g + 0.114 * b < 150;
                })()
              : false;
            return (
              <div
                key={color + index}
                className="flex aspect-[4/3] items-end p-4 text-[13px] sm:p-6"
                style={{ backgroundColor: color, color: dark ? "#fff" : "var(--idy-ink)" }}
              >
                {color.toUpperCase()}
              </div>
            );
          })}
        </section>
      )}

      {/* Logos */}
      {project.logos && project.logos.length > 0 && (
        <section className="mt-2 grid sm:mt-3 md:grid-cols-2" aria-label="Logos">
          {project.logos.map((logo, index) => (
            <div key={logo.url + index} className={`flex aspect-video items-center justify-center p-10 ${index % 2 ? "bg-white" : "bg-[var(--idy-band)]"}`}>
              <ImageWithFallback src={logo.url} alt={logo.description || `${title} logo ${index + 1}`} className="max-h-[60%] max-w-[60%] object-contain" />
            </div>
          ))}
        </section>
      )}

      {/* Typography */}
      {project.typography && project.typography.length > 0 && (
        <section className="px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <div className="idy-cols">
            {sectionHeading("Typography")}
            <div className="grid gap-10">
              {project.typography.map((item, index) => (
                <div key={(item.fontFamily || "font") + index} className="border-t border-dotted border-[var(--idy-mid)] pt-6">
                  <p style={{ fontFamily: item.fontFamily, fontSize: "clamp(40px, 6vw, 88px)", lineHeight: 1 }}>
                    {item.sampleText || "Aa Bb Cc 123"}
                  </p>
                  <p className="mt-4 text-[13px] text-[var(--idy-mid)]">{item.fontFamily}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Mockups */}
      {project.mockups && project.mockups.length > 0 && (
        <section className="mt-2 bg-[var(--idy-band)] px-5 py-16 sm:mt-3 sm:px-8 sm:py-24 lg:px-12" aria-label="Screens">
          <div className="flex flex-wrap justify-center gap-8 sm:gap-12">
            {project.mockups.map((mockup, index) => (
              <figure key={mockup.id || mockup.imageUrl + index} className="m-0 flex flex-col items-center">
                <IPhoneMockup
                  screenImage={mockup.imageUrl}
                  alt={mockup.title || `${title} screen ${index + 1}`}
                  onClick={() => setFullscreenIndex((project.images?.length || 0) + index)}
                />
                {mockup.title && <figcaption className="mt-4 max-w-xs text-center text-[13px] text-[var(--idy-mid)]">{mockup.title}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Case study, set as label / text rows */}
      {project.caseStudy && (caseStudySections.length > 0 || project.caseStudy.oneLineSummary) && (
        <section className="px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          {project.caseStudy.oneLineSummary && (
            <div className="idy-cols mb-14">
              <span />
              <p className="max-w-[30ch] text-[clamp(26px,3.2vw,44px)] font-bold leading-[1.1] tracking-[-0.02em]">
                {project.caseStudy.oneLineSummary}
              </p>
            </div>
          )}
          <div className="grid">
            {caseStudySections.map(([label, value]) => (
              <div key={label} className="idy-cols border-t border-dotted border-[var(--idy-mid)] py-6">
                {sectionHeading(label as string)}
                <p className="max-w-[62ch] whitespace-pre-wrap text-[16px] leading-7">{value}</p>
              </div>
            ))}
            {project.caseStudy.objectives && project.caseStudy.objectives.filter(Boolean).length > 0 && (
              <div className="idy-cols border-t border-dotted border-[var(--idy-mid)] py-6">
                {sectionHeading("Objectives")}
                <ol className="m-0 max-w-[62ch] list-decimal space-y-2 pl-5 text-[16px] leading-7">
                  {project.caseStudy.objectives.filter(Boolean).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
                </ol>
              </div>
            )}
            {project.caseStudy.whatWeDid && project.caseStudy.whatWeDid.length > 0 && (
              <div className="idy-cols border-t border-dotted border-[var(--idy-mid)] py-6">
                {sectionHeading("What we did")}
                <div className="max-w-[62ch] space-y-5 text-[16px] leading-7">
                  {project.caseStudy.whatWeDid.map((group, index) => (
                    <div key={`${group.category}-${index}`}>
                      {group.category && <p className="font-bold">{group.category}</p>}
                      <ul className="m-0 list-disc space-y-1 pl-5">
                        {group.items.filter(Boolean).map((item, itemIndex) => <li key={`${item}-${itemIndex}`}>{item}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Next project fills the screen */}
      {nextProject && onNavigate && (
        <a
          href={projectPath(nextProject)}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
            event.preventDefault();
            onNavigate("next");
          }}
          className="group mt-16 block sm:mt-24"
        >
          <div className="idy-cols px-5 pb-5 sm:px-8 lg:px-12">
            <p className="idy-label">Next project</p>
            <p className="font-bold transition-opacity duration-300 group-hover:opacity-60" style={{ fontSize: "clamp(32px, 5vw, 72px)", lineHeight: 1, letterSpacing: "-0.03em" }}>
              {nextTitle}
            </p>
          </div>
          {nextHero ? (
            <div className="idy-frame idy-reveal h-[80svh] w-full">
              <img src={nextHero} alt="" loading="lazy" decoding="async" />
            </div>
          ) : (
            <hr className="idy-rule mx-5 sm:mx-8 lg:mx-12" />
          )}
        </a>
      )}

      {/* Close */}
      <footer className="bg-[var(--idy-band)] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
        <div className="idy-cols">
          <p className="idy-label pt-2">Work together</p>
          <div>
            <p className="mb-8 max-w-[22ch] font-bold" style={{ fontSize: "clamp(28px, 3.6vw, 48px)", lineHeight: 1.05, letterSpacing: "-0.02em" }}>
              Have a project in mind?
            </p>
            <div className="flex flex-wrap gap-x-9 gap-y-3 text-[17px]">
              {onContactClick && (
                <button type="button" onClick={onContactClick} className="idy-link">Get in touch</button>
              )}
              <button type="button" onClick={onBack} className="idy-link">All work</button>
              {onNavigate && (
                <button type="button" onClick={() => onNavigate("prev")} className="idy-link">Previous project</button>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Fullscreen Image Gallery */}
      {fullscreenIndex !== null && allImages[fullscreenIndex] && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50 p-4"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          {/* Close Button */}
          <button
            onClick={() => setFullscreenIndex(null)}
            className="liquid-glass-button liquid-glass-icon absolute top-4 right-4 z-10 p-2 text-white transition-all sm:top-6 sm:right-6 sm:p-3"
            aria-label="Close fullscreen"
          >
            <X size={24} className="sm:w-6 sm:h-6" />
          </button>

          {/* Image Counter */}
          <div className="absolute top-4 left-4 sm:top-6 sm:left-6 bg-black bg-opacity-50 text-white px-3 py-2 rounded-lg text-sm sm:text-base z-10">
            {fullscreenIndex + 1} / {allImages.length}
          </div>

          {/* HD Image Display (1920x1080) */}
          <div 
            className="relative w-full h-full flex items-center justify-center"
            style={{ maxWidth: '1920px', maxHeight: '1080px' }}
          >
            <ImageWithFallback
              src={allImages[fullscreenIndex].url}
              alt={`Image ${fullscreenIndex + 1}`}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Caption for mockups */}
          {allImages[fullscreenIndex].type === 'mockup' && allImages[fullscreenIndex].caption && (
            <div className="absolute bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 bg-black bg-opacity-70 text-white px-4 py-2 rounded-lg max-w-2xl text-center text-sm sm:text-base">
              {allImages[fullscreenIndex].caption}
            </div>
          )}

          {/* Bottom Navigation Bar */}
          {allImages.length > 1 && (
            <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 backdrop-blur-sm z-10">
              <div className="max-w-4xl mx-auto px-4 py-4 sm:py-6 flex items-center justify-between gap-4">
                <button
                  onClick={handlePrevImage}
                  className="liquid-glass-button flex items-center gap-2 rounded-full px-4 py-2 text-white transition-all sm:px-6 sm:py-3"
                  aria-label="Previous image"
                >
                  <ChevronLeft size={20} className="sm:w-6 sm:h-6" />
                  <span className="hidden sm:inline text-sm sm:text-base">Previous</span>
                </button>

                {/* Mobile Swipe Indicator */}
                <div className="sm:hidden text-white text-opacity-60 px-3 py-2 text-xs">
                  ← Swipe →
                </div>

                <button
                  onClick={handleNextImage}
                  className="liquid-glass-button flex items-center gap-2 rounded-full px-4 py-2 text-white transition-all sm:px-6 sm:py-3"
                  aria-label="Next image"
                >
                  <span className="hidden sm:inline text-sm sm:text-base">Next</span>
                  <ChevronRight size={20} className="sm:w-6 sm:h-6" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

export default ProjectDetailPage;
