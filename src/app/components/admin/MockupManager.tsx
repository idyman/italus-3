import { useRef, useState } from "react";
import { Plus, Trash2, GripVertical, Upload, Loader2, Link2, ChevronDown } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import type { MockupItem } from "../../App";
import { uploadFile, deleteFileByUrl } from "../../../lib/uploadFile";
import { toast } from "sonner";
import { FirebaseImageUploader } from "./FirebaseImageUploader";
import { IPhoneMockup } from "../iPhoneMockup";

interface MockupManagerProps {
  mockups: MockupItem[];
  onChange: (mockups: MockupItem[]) => void;
}

export function MockupManager({ mockups, onChange }: MockupManagerProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlField, setShowUrlField] = useState(false);
  const [pasteUrl, setPasteUrl] = useState("");
  const [pasteTitle, setPasteTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const worksPreviewMockups = mockups.slice(0, 3);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const uploaded: MockupItem[] = [];
      for (const file of Array.from(files)) {
        try {
          const url = await uploadFile(file, {
            folder: "mockups",
            maxSizeBytes: 10 * 1024 * 1024,
            allowedMimePrefix: "image/",
            allowedExtensions: ["jpg", "jpeg", "png", "gif", "webp", "svg"],
          });
          uploaded.push({
            id: `${Date.now()}-${uploaded.length}`,
            imageUrl: url,
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unknown error";
          toast.error(`Failed to upload ${file.name}: ${message}`);
        }
      }
      if (uploaded.length > 0) {
        onChange([...mockups, ...uploaded]);
        toast.success(`Added ${uploaded.length} mockup${uploaded.length === 1 ? "" : "s"}`);
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isUploading) return;
    handleFilesSelected(e.dataTransfer.files);
  };

  const handleAddFromUrl = () => {
    const trimmed = pasteUrl.trim();
    if (!trimmed) return;
    onChange([
      ...mockups,
      {
        id: Date.now().toString(),
        imageUrl: trimmed,
        title: pasteTitle.trim() || undefined,
      },
    ]);
    setPasteUrl("");
    setPasteTitle("");
    toast.success("Mockup added");
  };

  const handleRemoveMockup = async (id: string) => {
    const removed = mockups.find((m) => m.id === id);
    onChange(mockups.filter((m) => m.id !== id));
    if (removed?.imageUrl) {
      try {
        await deleteFileByUrl(removed.imageUrl);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Storage cleanup failed";
        toast.warning(`Mockup removed, but Storage cleanup failed: ${message}`);
      }
    }
  };

  const handleUpdateMockup = (id: string, field: "imageUrl" | "title", value: string) => {
    onChange(mockups.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
  };

  return (
    <div className="space-y-4">
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
        <p className="text-sm text-purple-900">
          📱 <strong>Add Mockup Screens:</strong> Drop one or more screen images below — each one becomes a separate mockup. You can edit titles and re-upload images per mockup after.
        </p>
      </div>

      {/* Primary uploader */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isUploading) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (!isUploading) fileInputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isUploading) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-4 py-10 text-center cursor-pointer transition-colors ${
          isDragging
            ? "border-black bg-white"
            : "border-gray-300 bg-white hover:border-gray-400"
        } ${isUploading ? "opacity-60 cursor-not-allowed" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFilesSelected(e.target.files)}
          disabled={isUploading}
        />
        {isUploading ? (
          <>
            <Loader2 className="w-7 h-7 text-gray-500 animate-spin" />
            <span className="text-sm font-medium text-gray-700">Uploading…</span>
          </>
        ) : (
          <>
            <Upload className="w-7 h-7 text-gray-500" />
            <div>
              <span className="text-base font-medium text-gray-800">
                {mockups.length === 0 ? "Drop screen images here" : `Add mockup #${mockups.length + 1}`}, or <span className="underline">browse</span>
              </span>
              <p className="text-xs text-gray-500 mt-1">
                JPG, PNG, GIF, WebP, or SVG · up to 10&nbsp;MB each · multiple files allowed
              </p>
            </div>
          </>
        )}
      </div>

      <Collapsible open={showUrlField} onOpenChange={setShowUrlField}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors"
          >
            <Link2 className="w-3 h-3" />
            {showUrlField ? "Hide URL field" : "Use URL instead"}
            <ChevronDown className={`w-3 h-3 transition-transform ${showUrlField ? "rotate-180" : ""}`} />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2 space-y-2">
          <div className="space-y-2">
            <Label className="text-xs">Screen Image URL</Label>
            <Input
              type="url"
              value={pasteUrl}
              onChange={(e) => setPasteUrl(e.target.value)}
              placeholder="https://i.imgur.com/xxxxx.png"
              className="text-sm font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Title (optional)</Label>
            <Input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Home Screen"
              className="text-sm"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleAddFromUrl}
            disabled={!pasteUrl.trim()}
            className="gap-1 w-full"
          >
            <Plus size={14} />
            Add from URL
          </Button>
        </CollapsibleContent>
      </Collapsible>

      {mockups.length > 0 && (
        <div className="space-y-3 mt-6">
          <h4 className="text-sm font-medium">Mockups ({mockups.length})</h4>
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-gray-800">Works preview</p>
                <p className="text-xs text-gray-500">
                  First {worksPreviewMockups.length} of 3 screen{worksPreviewMockups.length === 1 ? "" : "s"} shown on the Works card.
                </p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs text-gray-600 ring-1 ring-gray-200">
                {worksPreviewMockups.length}/3
              </span>
            </div>
            <div className="flex min-h-[250px] items-end justify-center gap-3 overflow-hidden rounded-md border border-gray-200 bg-white p-4">
              {worksPreviewMockups.map((mockup, previewIndex) => (
                <IPhoneMockup
                  key={`${mockup.id || mockup.imageUrl}-works-preview-${previewIndex}`}
                  screenImage={mockup.imageUrl}
                  alt={mockup.title || `Works preview screen ${previewIndex + 1}`}
                  className="h-[237px] w-[116px]"
                  frameClassName="origin-top-left scale-[0.32]"
                />
              ))}
              {Array.from({ length: Math.max(0, 3 - worksPreviewMockups.length) }).map((_, emptyIndex) => (
                <div
                  key={`empty-preview-${emptyIndex}`}
                  className="flex h-[237px] w-[116px] items-center justify-center rounded-[18px] border border-dashed border-gray-300 bg-white/60 text-center text-xs text-gray-400"
                >
                  Add screen
                </div>
              ))}
            </div>
          </div>
          {mockups.map((mockup, idx) => (
            <div
              key={mockup.id}
              className="border border-gray-200 rounded-lg p-4 space-y-3 bg-white"
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-2 cursor-move text-gray-400">
                  <GripVertical className="w-4 h-4" />
                </div>

                <div className="flex-1 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700">Mockup {idx + 1}</span>
                  </div>

                  <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_180px] md:items-start">
                    <FirebaseImageUploader
                      value={mockup.imageUrl}
                      onChange={(url) => handleUpdateMockup(mockup.id, "imageUrl", url)}
                      folder="mockups"
                      previewClassName="w-full h-48"
                      previewObjectFit="contain"
                      previewAlt={mockup.title || `Screen ${idx + 1}`}
                    />
                    {mockup.imageUrl && (
                      <div className="flex justify-center rounded-lg border border-gray-200 bg-white p-4">
                        <IPhoneMockup
                          screenImage={mockup.imageUrl}
                          alt={mockup.title || `iPhone mockup ${idx + 1}`}
                          className="h-[310px]"
                          frameClassName="origin-top scale-[0.4]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Title (optional)</Label>
                    <Input
                      type="text"
                      value={mockup.title || ""}
                      onChange={(e) => handleUpdateMockup(mockup.id, "title", e.target.value)}
                      placeholder="Home Screen"
                      className="text-sm"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveMockup(mockup.id)}
                  className="flex-shrink-0 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Remove mockup"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
