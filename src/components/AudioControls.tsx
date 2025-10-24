import { Play, Pause, SkipBack, SkipForward, Loader2 } from "lucide-react"; // Added Loader2
// Corrected import paths using the '@/' alias
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

interface AudioControlsProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  currentTime: number;
  duration: number;
  onSeek: (value: number) => void;
  isAudioReady: boolean; // Added prop to know if audio can be played
}

export const AudioControls = ({
  isPlaying,
  onPlayPause,
  currentTime,
  duration,
  onSeek,
  isAudioReady, // Use the prop
}: AudioControlsProps) => {
  const formatTime = (time: number) => {
     if (!isFinite(time) || time < 0) return "0:00"; // Handle invalid times
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

   const handleSkip = (offset: number) => {
     // Ensure seek happens only within valid bounds
     const newTime = Math.max(0, Math.min(duration || 0, currentTime + offset));
     if (isFinite(newTime)) {
         onSeek(newTime);
     }
   };

   // Disable controls if duration is 0 or invalid, or if audio isn't ready
   const controlsDisabled = !isAudioReady || duration <= 0 || !isFinite(duration);
   // Show loading specifically on play button if not ready but has a source loaded (implies loading state)
   const showLoading = !isAudioReady && !!duration && isFinite(duration) && !isPlaying; // Check duration exists too


  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-center gap-4"> {/* Centered controls */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => handleSkip(-10)} // Skip back 10 seconds
          className="text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
          // Disable skip back if not ready OR if already at the beginning
          disabled={controlsDisabled || currentTime < 1}
          aria-label="Skip back 10 seconds"
        >
          <SkipBack className="w-5 h-5" />
        </Button>

        <Button
          onClick={onPlayPause}
          size="icon"
          className="w-14 h-14 rounded-full bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-all neon-glow disabled:opacity-50 disabled:cursor-not-allowed"
           // Disable play/pause only if audio isn't ready AND duration is 0 (meaning no file loaded yet)
           // Allow clicking play even if loading, handlePlayPause logic manages the state.
          disabled={!isAudioReady && duration <= 0}
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {showLoading ? (
            <Loader2 className="w-6 h-6 animate-spin" /> // Loading indicator
          ) : isPlaying ? (
            <Pause className="w-6 h-6" fill="currentColor" />
          ) : (
            <Play className="w-6 h-6 ml-1" fill="currentColor" /> // Added ml-1 for better centering
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
           onClick={() => handleSkip(10)} // Skip forward 10 seconds
          className="text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
           // Disable skip forward if not ready OR if already at (or very near) the end
          disabled={controlsDisabled || currentTime >= (duration - 0.1)} // Added small buffer for end
          aria-label="Skip forward 10 seconds"
        >
          <SkipForward className="w-5 h-5" />
        </Button>
      </div>

      <div className="space-y-2">
        <Slider
          value={[currentTime]}
          max={duration || 1} // Use 1 as max if duration is 0 to prevent errors
          step={0.1}
          onValueChange={(value) => onSeek(value[0])}
          className={`cursor-pointer ${controlsDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          disabled={controlsDisabled}
          aria-label="Audio progress"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          {/* Display time even if disabled, but might show 0:00 / 0:00 */}
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
};

