import { Upload, Music, Link as LinkIcon, Loader2 } from "lucide-react"; // Added Loader2
import { useCallback } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress"; // Import Progress

interface RemixUploadSectionProps {
  onFileSelect: (file: File) => void; // Becomes the trigger to start upload
  currentFileName?: string;
  isUploading: boolean; // New prop for loading state
  uploadProgress: number; // New prop for progress (0-100)
}

export const RemixUploadSection = ({
    onFileSelect,
    currentFileName,
    isUploading,
    uploadProgress
}: RemixUploadSectionProps) => {

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (isUploading) return; // Prevent drop while uploading
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("audio/")) {
        onFileSelect(file); // Trigger upload process in parent
        // toast.success("Starting upload..."); // Parent will handle toast
      } else {
        toast.error("Please upload an audio file");
      }
    },
    [onFileSelect, isUploading] // Added isUploading dependency
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (isUploading) return; // Prevent select while uploading
      const file = e.target.files?.[0];
      if (file) {
        onFileSelect(file); // Trigger upload process in parent
        // toast.success("Starting upload..."); // Parent will handle toast
      }
      // Reset input value so the same file can be selected again
      e.target.value = '';
    },
    [onFileSelect, isUploading] // Added isUploading dependency
  );

  return (
    <div className="glass rounded-2xl p-6 space-y-6">
      <h2 className="text-2xl font-bold text-primary neon-text">Upload & Input</h2>

      {/* File Upload Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); /* Add visual feedback if needed */ }}
        className={`border-dashed border-2 rounded-xl p-8 transition-all duration-300 ${isUploading ? 'cursor-not-allowed opacity-70 border-muted' : 'cursor-pointer group border-primary/30 hover:border-primary/60'}`}
      >
        <input
          type="file"
          accept="audio/*"
          onChange={handleFileInput}
          className="hidden"
          id="remix-audio-upload"
          disabled={isUploading} // Disable input during upload
        />
        <label htmlFor="remix-audio-upload" className={`${isUploading ? 'cursor-not-allowed' : 'cursor-pointer'} flex flex-col items-center gap-4`}>
          {isUploading ? (
            <>
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <div className="text-center w-full">
                <p className="text-lg font-semibold text-foreground">Uploading...</p>
                <Progress value={uploadProgress} className="mt-3 h-2" />
                <p className="text-sm text-muted-foreground mt-2">{uploadProgress.toFixed(0)}%</p>
              </div>
            </>
          ) : currentFileName ? (
            <>
              <Music className="w-12 h-12 text-primary animate-pulse-glow" />
              <div className="text-center">
                <p className="text-lg font-semibold text-primary">{currentFileName}</p>
                <p className="text-sm text-muted-foreground mt-2">Click or drag to change</p>
              </div>
            </>
          ) : (
            <>
              <Upload className="w-12 h-12 text-primary/60 group-hover:text-primary transition-colors animate-float" />
              <div className="text-center">
                <p className="text-lg font-semibold text-foreground">Drop your track here</p>
                <p className="text-sm text-muted-foreground mt-2">MP3, WAV, OGG, M4A</p>
              </div>
            </>
          )}
        </label>
      </div>

      {/* YouTube Link Input (Placeholder) */}
      <div className="space-y-2">
        <label className="text-sm text-muted-foreground flex items-center gap-2">
          <LinkIcon className="w-4 h-4" />
          Or paste a YouTube link (coming soon)
        </label>
        <Input
          type="text"
          placeholder="https://youtube.com/watch?v=..."
          disabled
          className="opacity-50"
        />
      </div>
    </div>
  );
};
