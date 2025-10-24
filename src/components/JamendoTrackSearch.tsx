import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
// Corrected relative import paths again - adjusting base level
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Loader2, Music, Play, AlertCircle } from 'lucide-react';
import { ScrollArea } from "./ui/scroll-area";
import { toast } from 'sonner';

// Define the structure of a Jamendo track object based on the API response
interface JamendoTrack {
  id: string;
  name: string;
  artist_name: string;
  album_name: string;
  image: string; // Album cover URL
  audio: string; // URL for streaming audio
  audiodownload: string; // URL for downloading audio (might require specific permissions/redirects)
  duration: number;
}

// Define the structure of the Jamendo API response
interface JamendoApiResponse {
  headers: {
    status: string;
    code: number;
    error_message?: string;
    warnings?: string;
  };
  results: JamendoTrack[];
}

// --- IMPORTANT ---
// Replace with your actual Jamendo Client ID
const JAMENDO_CLIENT_ID = '5002852b';
// --- IMPORTANT ---

const JAMENDO_API_BASE = 'https://api.jamendo.com/v3.0';

// Function to fetch tracks from Jamendo API
const fetchJamendoTracks = async (searchTerm: string): Promise<JamendoTrack[]> => {
    if (!searchTerm.trim()) {
        return []; // Don't search if the term is empty
    }
    if (JAMENDO_CLIENT_ID === 'YOUR_JAMENDO_CLIENT_ID') {
        toast.error("Jamendo Client ID not set. Please update it in JamendoTrackSearch.tsx.");
        throw new Error("Jamendo Client ID not configured.");
    }

  const url = `${JAMENDO_API_BASE}/tracks/?client_id=${JAMENDO_CLIENT_ID}&format=jsonpretty&limit=20&search=${encodeURIComponent(searchTerm)}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data: JamendoApiResponse = await response.json();

    // Check Jamendo API specific errors
    if (data.headers.status !== 'success') {
        throw new Error(`Jamendo API Error: ${data.headers.error_message || 'Unknown error'}`);
    }

    // Filter results to ensure they have an audio URL
    const validTracks = data.results.filter(track => track.audio);
    console.log("Fetched Jamendo tracks:", validTracks);
    return validTracks;
  } catch (error) {
    console.error("Failed to fetch Jamendo tracks:", error);
    toast.error(`Failed to fetch tracks: ${error instanceof Error ? error.message : 'Unknown error'}`);
    throw error; // Re-throw error for react-query to handle
  }
};

interface JamendoTrackSearchProps {
  onTrackSelect: (trackUrl: string, trackName: string) => void; // Callback with URL and name
}

export const JamendoTrackSearch: React.FC<JamendoTrackSearchProps> = ({ onTrackSelect }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  // Debounce search term
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500); // Wait 500ms after user stops typing

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  const { data: tracks, isLoading, error, isFetching } = useQuery<JamendoTrack[], Error>({
      queryKey: ['jamendoTracks', debouncedSearchTerm],
      queryFn: () => fetchJamendoTracks(debouncedSearchTerm),
      enabled: !!debouncedSearchTerm && debouncedSearchTerm !== '', // Only run query if debouncedSearchTerm is not empty
      staleTime: 1000 * 60 * 5, // Cache results for 5 minutes
      gcTime: 1000 * 60 * 10 // Keep data in cache for 10 mins even if unused
  });

  const handleSelectTrack = (track: JamendoTrack) => {
    console.log("Selected track:", track);
    // Prefer audiodownload if available and potentially more stable, fallback to audio
    const urlToUse = track.audiodownload || track.audio;
    if (urlToUse) {
        // Jamendo URLs might need appending client_id for direct access sometimes,
        // but often the direct URLs work for basic streaming. Let's try without first.
        onTrackSelect(urlToUse, track.name);
        toast.success(`Selected "${track.name}"`);
    } else {
        toast.error("No streamable URL found for this track.");
    }
  };


  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <h3 className="text-xl font-semibold text-primary neon-text">Browse Jamendo Tracks</h3>
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder="Search for tracks (e.g., 'ambient piano')"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-grow"
        />
        {(isLoading || isFetching) && <Loader2 className="animate-spin text-primary" />}
      </div>

       {error && (
            <div className="flex items-center gap-2 text-destructive p-2 bg-destructive/10 rounded-md">
                 <AlertCircle className="w-5 h-5" />
                 <p className="text-sm">Error fetching tracks: {error.message}</p>
            </div>
       )}

      <ScrollArea className="h-[300px] border border-border/50 rounded-md">
        <div className="p-4 space-y-3">
          {!debouncedSearchTerm && !isLoading && (
               <p className="text-sm text-muted-foreground text-center pt-10">
                   Start typing to search for tracks on Jamendo.
               </p>
          )}
          {debouncedSearchTerm && !isLoading && !isFetching && tracks?.length === 0 && (
            <p className="text-sm text-muted-foreground text-center pt-10">No tracks found for "{debouncedSearchTerm}".</p>
          )}
          {tracks && tracks.map((track) => (
            <div key={track.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 transition-colors">
              <img src={track.image || '/placeholder.svg'} alt={track.album_name} className="w-12 h-12 rounded-md object-cover" onError={(e) => e.currentTarget.src = '/placeholder.svg'}/>
              <div className="flex-grow min-w-0">
                <p className="text-sm font-medium text-foreground truncate" title={track.name}>{track.name}</p>
                <p className="text-xs text-muted-foreground truncate" title={track.artist_name}>{track.artist_name}</p>
              </div>
              <Button
                  size="icon"
                  variant="ghost"
                  className="text-primary hover:text-primary/80"
                  onClick={() => handleSelectTrack(track)}
                  title={`Select "${track.name}"`}
              >
                <Play className="w-5 h-5" />
              </Button>
            </div>
          ))}
           {(isLoading || isFetching) && debouncedSearchTerm && (
               <div className="flex justify-center items-center h-full pt-10">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
               </div>
           )}
        </div>
      </ScrollArea>
       <p className="text-xs text-muted-foreground text-center">
           Music provided by <a href="https://jamendo.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">Jamendo</a> under Creative Commons licenses.
       </p>
    </div>
  );
};

