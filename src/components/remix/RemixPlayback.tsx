import { useState, useEffect } from "react"; // Added useEffect
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipBack, SkipForward, Loader2 } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

interface RemixPlaybackProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  currentTime: number;
  duration: number;
  onSeek: (value: number) => void;
  isAudioReady: boolean;
  onToggleVersion: (version: 'original' | 'remixed') => void;
  hasRemix: boolean;
  // EQ levels passed down for display
  bassLevel?: number; // Optional prop for bass level (0-100)
  midLevel?: number; // Optional prop for mid level (0-100)
  trebleLevel?: number; // Optional prop for treble level (0-100)
  audioElementRef?: React.RefObject<HTMLAudioElement>; // Pass audio element ref for volume control
}

export const RemixPlayback = ({
  isPlaying,
  onPlayPause,
  currentTime,
  duration,
  onSeek,
  isAudioReady,
  onToggleVersion,
  hasRemix,
  bassLevel = 50, // Default EQ levels if not provided
  midLevel = 50,
  trebleLevel = 50,
  audioElementRef // Receive the audio element ref
}: RemixPlaybackProps) => {
  const [volume, setVolume] = useState(75); // Local volume state
  const [currentVersion, setCurrentVersion] = useState<'original' | 'remixed'>('original');

  // Effect to update the audio element's volume when the slider changes
  useEffect(() => {
    if (audioElementRef?.current) {
      audioElementRef.current.volume = volume / 100;
    }
  }, [volume, audioElementRef]);

  // Effect to reset currentVersion if hasRemix becomes false
  useEffect(() => {
      if (!hasRemix && currentVersion === 'remixed') {
          setCurrentVersion('original');
      }
  }, [hasRemix, currentVersion]);


  const formatTime = (time: number): string => {
     if (!Number.isFinite(time) || time < 0) {
       return "0:00";
     }
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const handleSeek = (value: number[]) => {
    if (duration > 0 && Number.isFinite(duration)) {
        onSeek(value[0]);
    }
  };

  const handleSkipBack = () => {
    if (duration > 0 && Number.isFinite(duration)) {
        onSeek(Math.max(0, currentTime - 10));
    }
  };

  const handleSkipForward = () => {
    if (duration > 0 && Number.isFinite(duration)) {
        onSeek(Math.min(duration, currentTime + 10));
    }
  };

  const handleVersionChange = (value: 'original' | 'remixed') => {
      // Only proceed if a value is selected (prevents issues if ToggleGroup allows deselection)
      if (value) {
         setCurrentVersion(value);
         onToggleVersion(value);
      }
  };

   const displayDb = (level: number): string => (((level - 50) / 50) * 15).toFixed(1);

  return (
    <div className="glass rounded-2xl p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-primary neon-text">Playback & Preview</h2>
         {hasRemix && (
             <ToggleGroup
                 type="single"
                 // No defaultValue needed if controlled by `value`
                 value={currentVersion} // Controlled component
                 onValueChange={handleVersionChange}
                 aria-label="Audio Version"
                 size="sm"
                 className="flex space-x-1 bg-background/50 p-1 rounded-md"
             >
                 <ToggleGroupItem
                    value="original"
                    aria-label="Play Original"
                    className={`px-3 py-1 text-xs rounded ${currentVersion === 'original' ? 'bg-primary/30 text-primary' : 'hover:bg-primary/10'}`}
                  >
                 Original
                 </ToggleGroupItem>
                 <ToggleGroupItem
                     value="remixed"
                     aria-label="Play Remixed"
                    className={`px-3 py-1 text-xs rounded ${currentVersion === 'remixed' ? 'bg-primary/30 text-primary' : 'hover:bg-primary/10'}`}
                 >
                 Remixed
                 </ToggleGroupItem>
             </ToggleGroup>
         )}
      </div>


      {/* Playback Controls */}
      <div className="flex items-center justify-center gap-4">
        <Button
          size="icon"
          variant="outline"
          onClick={handleSkipBack}
          disabled={!isAudioReady || duration <= 0}
          className="hover-lift disabled:opacity-50"
        >
          <SkipBack className="w-5 h-5" />
        </Button>

        <Button
          size="icon"
          onClick={onPlayPause}
          disabled={!isAudioReady}
          className={`w-14 h-14 rounded-full bg-gradient-to-r from-primary via-secondary to-accent transition-opacity duration-300 ${isAudioReady ? 'hover:opacity-90 animate-glow-pulse' : 'opacity-50 cursor-not-allowed'}`}
        >
           {!isAudioReady && audioSourceExists(audioElementRef) ? ( // Show loading only if source exists but not ready
             <Loader2 className="w-6 h-6 animate-spin" />
           ) : isPlaying ? (
            <Pause className="w-6 h-6" />
          ) : (
            <Play className="w-6 h-6 ml-1" />
          )}
        </Button>

        <Button
          size="icon"
          variant="outline"
          onClick={handleSkipForward}
           disabled={!isAudioReady || duration <= 0}
          className="hover-lift disabled:opacity-50"
        >
          <SkipForward className="w-5 h-5" />
        </Button>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <Slider
          value={[currentTime]}
          onValueChange={handleSeek}
          max={duration > 0 && Number.isFinite(duration) ? duration : 100}
          step={0.1}
          disabled={!isAudioReady || duration <= 0}
          className="w-full [&>span:first-child]:h-1.5 [&>span:first-child>span]:h-1.5 [&>span:last-child]:h-4 [&>span:last-child]:w-4" // Slightly smaller slider
        />
        <div className="flex justify-between text-xs text-muted-foreground font-mono">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Volume Control */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-foreground">Volume</label>
          <span className="text-sm text-primary font-mono">{volume}%</span>
        </div>
        <Slider
          value={[volume]}
          onValueChange={(v) => setVolume(v[0])}
          min={0}
          max={100}
          step={1}
          className="w-full [&>span:first-child]:h-1.5 [&>span:first-child>span]:h-1.5 [&>span:last-child]:h-4 [&>span:last-child]:w-4" // Smaller slider
        />
      </div>

       {/* EQ Sliders (UI Only) */}
       <div className="space-y-4 pt-4 border-t border-border/30">
         <h3 className="text-sm font-semibold text-foreground opacity-70">EQ Preview (Applied via Effects Lab)</h3>
          {/* Use 'disabled' prop to make sliders non-interactive */}
         <div className="grid grid-cols-3 gap-4 opacity-70">
           <div className="space-y-2">
             <label className="text-xs text-muted-foreground block text-center">Bass</label>
             <Slider
               value={[bassLevel]}
               disabled // Use disabled instead of readOnly
               min={0}
               max={100}
               orientation="vertical"
               className="h-24 mx-auto cursor-not-allowed [&>span:last-child]:hidden" // Hide thumb
             />
             <div className="text-xs text-center text-primary font-mono">{displayDb(bassLevel)} dB</div>
           </div>

           <div className="space-y-2">
             <label className="text-xs text-muted-foreground block text-center">Mid</label>
             <Slider
               value={[midLevel]}
               disabled // Use disabled instead of readOnly
               min={0}
               max={100}
               orientation="vertical"
               className="h-24 mx-auto cursor-not-allowed [&>span:last-child]:hidden" // Hide thumb
             />
             <div className="text-xs text-center text-primary font-mono">{displayDb(midLevel)} dB</div>
           </div>

           <div className="space-y-2">
             <label className="text-xs text-muted-foreground block text-center">Treble</label>
             <Slider
               value={[trebleLevel]}
               disabled // Use disabled instead of readOnly
               min={0}
               max={100}
               orientation="vertical"
               className="h-24 mx-auto cursor-not-allowed [&>span:last-child]:hidden" // Hide thumb
             />
             <div className="text-xs text-center text-primary font-mono">{displayDb(trebleLevel)} dB</div>
           </div>
         </div>
       </div>

    </div>
  );
};

// Helper function to check if audio source exists
const audioSourceExists = (ref: React.RefObject<HTMLAudioElement> | undefined): boolean => {
    return !!ref?.current?.src;
};

