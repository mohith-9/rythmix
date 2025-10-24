import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Undo, Redo, ZoomIn, ZoomOut } from "lucide-react";
import { Slider } from "@/components/ui/slider";

interface TimelineEditorProps {
  audioElement?: HTMLAudioElement | null;
  currentTime?: number;
  duration?: number;
}

export const TimelineEditor = ({ audioElement, currentTime = 0, duration = 100 }: TimelineEditorProps) => {
  const [zoom, setZoom] = useState(100);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Simulated segments (color-coded layers)
  const segments = [
    { id: 1, label: "Vocals", color: "bg-blue-500/30", start: 0, width: 30 },
    { id: 2, label: "Drums", color: "bg-purple-500/30", start: 30, width: 25 },
    { id: 3, label: "Bass", color: "bg-pink-500/30", start: 55, width: 20 },
    { id: 4, label: "Synth", color: "bg-green-500/30", start: 75, width: 25 },
  ];

  const handleZoomIn = () => setZoom(Math.min(zoom + 25, 200));
  const handleZoomOut = () => setZoom(Math.max(zoom - 25, 50));

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-primary neon-text">Timeline Editor</h2>
        <div className="flex gap-2">
          <Button 
            size="icon" 
            variant="outline" 
            disabled={!canUndo}
            className="hover-lift"
          >
            <Undo className="w-4 h-4" />
          </Button>
          <Button 
            size="icon" 
            variant="outline" 
            disabled={!canRedo}
            className="hover-lift"
          >
            <Redo className="w-4 h-4" />
          </Button>
          <Button 
            size="icon" 
            variant="outline" 
            onClick={handleZoomOut}
            className="hover-lift"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <Button 
            size="icon" 
            variant="outline" 
            onClick={handleZoomIn}
            className="hover-lift"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Zoom Level Indicator */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">Zoom:</span>
        <div className="flex-1">
          <Slider
            value={[zoom]}
            onValueChange={(v) => setZoom(v[0])}
            min={50}
            max={200}
            step={25}
          />
        </div>
        <span className="text-xs text-primary font-mono">{zoom}%</span>
      </div>

      {/* Waveform Timeline */}
      <div className="relative bg-background/50 rounded-lg p-4 min-h-[200px] overflow-x-auto" style={{ zoom: `${zoom}%` }}>
        {/* Playhead */}
        <div 
          className="absolute top-0 bottom-0 w-0.5 bg-primary z-10 transition-all"
          style={{ left: `${progressPercent}%` }}
        >
          <div className="absolute -top-1 -left-1.5 w-3 h-3 bg-primary rounded-full animate-pulse-glow" />
        </div>

        {/* Waveform Background */}
        <div className="h-24 bg-gradient-to-r from-primary/5 via-secondary/5 to-accent/5 rounded-lg mb-4 relative overflow-hidden">
          {/* Simulated waveform bars */}
          <div className="absolute inset-0 flex items-center justify-around px-2">
            {Array.from({ length: 100 }).map((_, i) => (
              <div
                key={i}
                className="w-1 bg-primary/30 rounded-full transition-all hover:bg-primary/60"
                style={{
                  height: `${Math.random() * 80 + 20}%`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Color-coded segments */}
        <div className="space-y-2">
          {segments.map((segment) => (
            <div key={segment.id} className="relative h-12 bg-background/30 rounded-lg overflow-hidden">
              <div
                className={`absolute h-full ${segment.color} border-l-2 border-primary/50 cursor-move hover:opacity-80 transition-opacity flex items-center px-3`}
                style={{
                  left: `${segment.start}%`,
                  width: `${segment.width}%`,
                }}
              >
                <span className="text-xs font-semibold text-foreground">{segment.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Drag segments to reorder • Click waveform to seek • Zoom for precision
      </p>
    </div>
  );
};
