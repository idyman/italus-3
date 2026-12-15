import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "../../components/ui/button";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_LOGO_SIZE = 5 * 1024 * 1024;

interface LogoUploaderProps {
  previewUrl: string;
  onChange: (file: File | null, previewUrl: string) => void;
}

export function LogoUploader({ previewUrl, onChange }: LogoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const selectFile = (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Use a PNG, JPG, JPEG, or WebP logo.");
      return;
    }
    if (file.size > MAX_LOGO_SIZE) {
      setError("Logo files must be 5 MB or smaller.");
      return;
    }

    setError("");
    const reader = new FileReader();
    reader.onload = () => onChange(file, String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => selectFile(event.target.files?.[0])}
      />

      {previewUrl ? (
        <div className="relative flex min-h-56 items-center justify-center overflow-hidden rounded-xl border-2 border-gray-200 bg-[linear-gradient(45deg,#f3f4f6_25%,transparent_25%),linear-gradient(-45deg,#f3f4f6_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f3f4f6_75%),linear-gradient(-45deg,transparent_75%,#f3f4f6_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] p-8">
          <img src={previewUrl} alt="Uploaded client logo" className="max-h-40 max-w-full object-contain" />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="absolute right-3 top-3 bg-white"
            onClick={() => {
              onChange(null, "");
              if (inputRef.current) inputRef.current.value = "";
            }}
            aria-label="Remove logo"
          >
            <X />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            selectFile(event.dataTransfer.files?.[0]);
          }}
          className="flex min-h-56 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-6 text-center transition-colors hover:border-black hover:bg-white"
        >
          <ImagePlus className="mb-4 h-9 w-9" />
          <span className="font-semibold">Drop your logo here or browse</span>
          <span className="mt-2 text-sm text-gray-500">PNG, JPG, JPEG, or WebP. Maximum 5 MB.</span>
        </button>
      )}

      {previewUrl && (
        <Button type="button" variant="outline" className="w-full" onClick={() => inputRef.current?.click()}>
          Replace logo
        </Button>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
