import { Button } from "@/components/ui/button"; // Using alias here as it's within components dir
import { ScrollArea } from "@/components/ui/scroll-area"; // Using alias here
import { Music, Play, Loader2 } from "lucide-react";
import { Timestamp } from "firebase/firestore";

// Define the structure of track metadata from Firestore
export interface TrackMetadata {
  id: string; // Firestore document ID
  fileName: string;
  downloadURL: string;
  storagePath: string;
  uploadTimestamp?: Timestamp; // Make optional
}

interface TrackListProps {
  tracks: TrackMetadata[];
  onSelectTrack: (track: TrackMetadata) => void;
  isLoading: boolean;
  currentTrackName?: string;
}

export const TrackList = ({ tracks, onSelectTrack, isLoading, currentTrackName }: TrackListProps) => {
  const formatDate = (timestamp: Timestamp | undefined) => {
    if (!timestamp) return 'N/A';
    // Convert Firestore Timestamp to JavaScript Date
    return timestamp.toDate().toLocaleDateString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric',
        // hour: '2-digit', minute: '2-digit' // Optional: Add time
    });
  };

  return (
    <div className="glass rounded-2xl p-6 space-y-4 h-96 flex flex-col">
      <h2 className="text-2xl font-bold text-primary neon-text">Your Uploads</h2>
      <ScrollArea className="flex-1 pr-4 -mr-4"> {/* Added negative margin to compensate for padding */}
        {isLoading && (
            <div className="flex justify-center items-center h-full">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
        )}
        {!isLoading && tracks.length === 0 && (
          <p className="text-muted-foreground text-center py-4 italic">No tracks uploaded yet. Use the uploader below!</p>
        )}
        {!isLoading && tracks.length > 0 && (
          <ul className="space-y-3">
            {tracks.map((track) => (
              <li key={track.id}>
                <Button
                  variant={currentTrackName === track.fileName ? "secondary" : "ghost"}
                  className="w-full justify-start h-auto py-3 px-4 hover-lift text-left transition-all duration-200 ease-in-out transform hover:scale-[1.02]" // Added subtle hover effect
                  onClick={() => onSelectTrack(track)}
                  title={`Load ${track.fileName}`} // Added title attribute
                >
                  <Music className="w-5 h-5 mr-3 text-primary flex-shrink-0" />
                  <div className="flex-1 overflow-hidden">
                    <p className="font-semibold text-foreground truncate">{track.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      Uploaded: {formatDate(track.uploadTimestamp)}
                    </p>
                  </div>
                   {currentTrackName === track.fileName && <Play className="w-4 h-4 ml-2 text-primary animate-pulse" />}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
};

