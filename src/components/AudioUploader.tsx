import { Upload, Music, Loader2 } from "lucide-react"; // Added Loader2
import { useCallback } from "react";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress"; // Import Progress

interface AudioUploaderProps {
  onFileSelect: (file: File) => void; // Becomes the trigger to start upload
  currentFileName?: string;
  isUploading: boolean; // New prop for loading state
  uploadProgress: number; // New prop for progress (0-100)
}

export const AudioUploader = ({
    onFileSelect,
    currentFileName,
    isUploading,
    uploadProgress
}: AudioUploaderProps) => {

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (isUploading) return; // Prevent drop while uploading
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("audio/")) {
        onFileSelect(file); // Trigger upload process in parent
        // toast.success("Starting upload..."); // Parent handles toast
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
        // toast.success("Starting upload..."); // Parent handles toast
      }
      // Reset input value so the same file can be selected again
      e.target.value = '';
    },
    [onFileSelect, isUploading] // Added isUploading dependency
  );

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => { e.preventDefault(); /* Add visual feedback if needed */ }}
      className={`glass rounded-2xl p-8 border-dashed border-2 transition-all duration-300 ${isUploading ? 'cursor-not-allowed opacity-70 border-muted' : 'cursor-pointer group border-primary/30 hover:border-primary/60'}`}
    >
      <input
        type="file"
        accept="audio/*"
        onChange={handleFileInput}
        className="hidden"
        id="audio-upload"
        disabled={isUploading} // Disable input during upload
      />
      <label htmlFor="audio-upload" className={`${isUploading ? 'cursor-not-allowed' : 'cursor-pointer'} flex flex-col items-center gap-4`}>
        {isUploading ? (
          <>
            <Loader2 className="w-16 h-16 text-primary animate-spin" />
            <div className="text-center w-full">
              <p className="text-lg font-semibold text-foreground">Uploading...</p>
              <Progress value={uploadProgress} className="mt-3 h-2" />
              <p className="text-sm text-muted-foreground mt-2">{uploadProgress.toFixed(0)}%</p>
            </div>
          </>
        ) : currentFileName ? (
          <>
            <Music className="w-16 h-16 text-primary animate-pulse-glow" />
            <div className="text-center">
              <p className="text-lg font-semibold text-primary neon-text">{currentFileName}</p>
              <p className="text-sm text-muted-foreground mt-2">Click or drag to change</p>
            </div>
          </>
        ) : (
          <>
            <Upload className="w-16 h-16 text-primary/60 group-hover:text-primary transition-colors animate-float" />
            <div className="text-center">
              <p className="text-lg font-semibold text-foreground">Drop your audio file here</p>
              <p className="text-sm text-muted-foreground mt-2">or click to browse</p>
              <p className="text-xs text-muted-foreground mt-4">Supports MP3, WAV, OGG, M4A</p>
            </div>
          </>
        )}
      </label>
    </div>
  );
};
