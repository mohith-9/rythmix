import { BarChart3, Activity, CircleDot, Sparkles } from "lucide-react";
import { Button } from "./ui/button";

export type VisualizationMode = "bars" | "waveform" | "circular" | "particles";

interface VisualizationModeSelectorProps {
  currentMode: VisualizationMode;
  onModeChange: (mode: VisualizationMode) => void;
}

const modes = [
  { id: "bars" as const, icon: BarChart3, label: "Frequency Bars" },
  { id: "waveform" as const, icon: Activity, label: "Waveform" },
  { id: "circular" as const, icon: CircleDot, label: "Circular" },
  { id: "particles" as const, icon: Sparkles, label: "Particles" },
];

export const VisualizationModeSelector = ({
  currentMode,
  onModeChange,
}: VisualizationModeSelectorProps) => {
  return (
    <div className="glass rounded-2xl p-4">
      <p className="text-sm font-medium mb-3 text-muted-foreground">Visualization Mode</p>
      <div className="grid grid-cols-2 gap-2">
        {modes.map((mode) => {
          const Icon = mode.icon;
          const isActive = currentMode === mode.id;
          return (
            <Button
              key={mode.id}
              onClick={() => onModeChange(mode.id)}
              variant="ghost"
              className={`flex flex-col gap-2 h-auto py-3 ${
                isActive
                  ? "bg-primary/20 text-primary border border-primary/50 neon-glow"
                  : "hover:bg-white/5"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs">{mode.label}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
};
