import { useRef, useState } from "react";
import { AlertCircle, ChevronDown, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { deleteFileByUrl, uploadFile } from "../../../lib/uploadFile";
import { Button } from "../ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface FirebaseVideoUploaderProps {
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}

const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

export function FirebaseVideoUploader({
  value,
  onChange,
  disabled = false,
}: FirebaseVideoUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [showUrlField, setShowUrlField] = useState(false);

  const uploadVideo = async (file: File) => {
    if (!file.type.startsWith("video/")) {
      toast.error("Please choose an MP4, WebM, or MOV video");
      return;
    }

    setIsUploading(true);
    try {
      const url = await uploadFile(file, {
        folder: "project-videos",
        maxSizeBytes: MAX_VIDEO_SIZE,
        allowedMimePrefix: "video/",
        allowedExtensions: ["mp4", "m4v", "mov", "webm"],
      });
      onChange(url);
      setPreviewError(false);
      toast.success("Project preview video uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Video upload failed");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleFiles = (files: FileList | null) => {
    if (files?.[0]) void uploadVideo(files[0]);
  };

  const handleRemove = async () => {
    const url = value;
    onChange("");
    setPreviewError(false);
    setShowUrlField(false);
    if (!url) return;

    setIsDeleting(true);
    try {
      await deleteFileByUrl(url);
    } catch (error) {
      toast.warning(
        `Video cleared, but Storage cleanup failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (value) {
    return (
      <div className="space-y-2">
        <Label className="text-xs">Project preview video</Label>
        <div className="relative aspect-video overflow-hidden rounded-lg border-2 border-gray-200 bg-black">
          {previewError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-50 p-4 text-center text-red-600">
              <AlertCircle className="mb-2 h-8 w-8" />
              <span className="text-sm font-medium">Video preview failed to load</span>
              <span className="mt-1 break-all text-xs text-red-500">{value}</span>
            </div>
          ) : (
            <video
              src={value}
              controls
              muted
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
              onError={() => setPreviewError(true)}
              onLoadedMetadata={() => setPreviewError(false)}
            />
          )}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleRemove}
            disabled={disabled || isUploading || isDeleting}
            className="absolute right-2 top-2 h-8 gap-1 shadow-md"
          >
            {isDeleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            {isDeleting ? "Removing..." : "Remove"}
          </Button>
        </div>
        <Collapsible open={showUrlField} onOpenChange={setShowUrlField}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-1.5 text-xs text-gray-500 transition-colors hover:text-gray-700"
            >
              <Link2 className="h-3 w-3" />
              {showUrlField ? "Hide URL" : "Edit URL manually"}
              <ChevronDown className={`h-3 w-3 transition-transform ${showUrlField ? "rotate-180" : ""}`} />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            <Input
              type="url"
              value={value}
              onChange={(event) => {
                onChange(event.target.value);
                setPreviewError(false);
              }}
              placeholder="https://..."
              className="font-mono text-xs"
              disabled={disabled}
            />
          </CollapsibleContent>
        </Collapsible>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled && !isUploading) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          if (!disabled && !isUploading) handleFiles(event.dataTransfer.files);
        }}
        onClick={() => {
          if (!disabled && !isUploading) fileInputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && !disabled && !isUploading) {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors ${
          isDragging ? "border-black bg-gray-50" : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
        } ${disabled || isUploading ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(event) => handleFiles(event.target.files)}
          disabled={disabled || isUploading}
        />
        {isUploading ? (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Uploading video...</span>
          </>
        ) : (
          <>
            <Upload className="h-6 w-6 text-gray-500" />
            <div>
              <span className="text-sm font-medium text-gray-700">
                Drop a video here, or <span className="underline">browse</span>
              </span>
              <p className="mt-1 text-xs text-gray-500">MP4, WebM, or MOV, up to 50 MB</p>
            </div>
          </>
        )}
      </div>
      <Collapsible open={showUrlField} onOpenChange={setShowUrlField}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-1.5 text-xs text-gray-500 transition-colors hover:text-gray-700"
          >
            <Link2 className="h-3 w-3" />
            {showUrlField ? "Hide URL field" : "Use video URL instead"}
            <ChevronDown className={`h-3 w-3 transition-transform ${showUrlField ? "rotate-180" : ""}`} />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <Input
            type="url"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="https://example.com/project-preview.mp4"
            className="font-mono text-xs"
            disabled={disabled}
          />
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
