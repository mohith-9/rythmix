import { Button } from "@/components/ui/button";
import { Download, Eye } from "lucide-react";
import { toast } from "sonner";

interface RemixExportProps {
  onSendToVisualizer?: () => void;
}

export const RemixExport = ({ onSendToVisualizer }: RemixExportProps) => {
  const handleDownload = () => {
    toast.success("Downloading remix... (simulated)");
    // Placeholder for actual download logic
  };

  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <h2 className="text-2xl font-bold text-primary neon-text">Export Options</h2>
      
      <div className="space-y-3">
        <Button 
          onClick={handleDownload}
          className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-opacity"
          size="lg"
        >
          <Download className="w-5 h-5 mr-2" />
          Download Remix
        </Button>

        <Button 
          onClick={onSendToVisualizer}
          variant="outline"
          className="w-full hover-lift"
          size="lg"
        >
          <Eye className="w-5 h-5 mr-2" />
          Send to Frequency Show
        </Button>
      </div>

      <p className="text-xs text-muted-foreground text-center pt-2">
        Remix the rhythm. Rewrite the vibe. ✨
      </p>
    </div>
  );
};
