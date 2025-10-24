import { useState, useRef, useEffect, useCallback, MutableRefObject } from "react"; // Added MutableRefObject
import { toast } from "sonner";
// Explicitly add .tsx extensions to imports
import { AudioUploader } from "@/components/AudioUploader.tsx";
import { AudioControls } from "@/components/AudioControls.tsx";
import { AudioVisualizer } from "@/components/AudioVisualizer.tsx";
import { VisualizationModeSelector, VisualizationMode } from "@/components/VisualizationModeSelector.tsx";
import { Navbar } from "@/components/Navbar.tsx";
import { Footer } from "@/components/Footer.tsx";
import { HeroBlock } from "@/components/HeroBlock.tsx";
import { FloatingParticles } from "@/components/FloatingParticles.tsx";
import { WaveformSVG } from "@/components/WaveformSVG.tsx";
import { RemixUploadSection } from "@/components/remix/RemixUploadSection.tsx";
import { RemixControls } from "@/components/remix/RemixControls.tsx";
import { TimelineEditor } from "@/components/remix/TimelineEditor.tsx";
import { RemixPlayback } from "@/components/remix/RemixPlayback.tsx";
import { RemixExport } from "@/components/remix/RemixExport.tsx";
import { JamendoTrackSearch } from "@/components/JamendoTrackSearch.tsx";


const Index = () => {
  // State for managing audio source (File, Jamendo URL, or null)
  const [audioSource, setAudioSource] = useState<File | string | null>(null);
  const [currentTrackName, setCurrentTrackName] = useState<string | undefined>(undefined);
  const [originalAudioUrl, setOriginalAudioUrl] = useState<string | null>(null); // Store original Blob URL
  const [remixedAudioUrl, setRemixedAudioUrl] = useState<string | null>(null); // Store remixed Blob URL

  // EQ levels state - needed for display in RemixPlayback
  const [bassLevel, setBassLevel] = useState(50);
  const [midLevel, setMidLevel] = useState(50);
  const [trebleLevel, setTrebleLevel] = useState(50);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [visualizationMode, setVisualizationMode] = useState<VisualizationMode>("bars");
  const [currentView, setCurrentView] = useState<"home" | "remix" | "visualizer">("home");
  const audioRef = useRef<HTMLAudioElement>(null);
  // Ensure the ref type matches what AudioVisualizer expects
  const audioContextRef = useRef<AudioContext | null>(null);
  const [isRemixing, setIsRemixing] = useState(false);
  const [isAudioReady, setIsAudioReady] = useState(false); // Track if audio can play
  // Fullscreen state
  const [isVisualizerFullscreen, setIsVisualizerFullscreen] = useState(false);


    // ---- Audio Loading and State Management ----

    // Effect to handle setting the audio element's source when audioSource changes
    useEffect(() => {
        setIsAudioReady(false); // Mark as not ready when source changes
        setIsPlaying(false);    // Stop playback
        setCurrentTime(0);      // Reset time
        setDuration(0);         // Reset duration
        setRemixedAudioUrl(null); // Clear previous remix


        let objectUrl: string | null = null; // To keep track of Blob URL

        const setupAudio = async () => {
             const audio = audioRef.current;
             if (!audio) return;

             // Ensure previous playback is stopped and reset state
             audio.pause();
             audio.currentTime = 0;


             if (audioSource instanceof File) {
                 setCurrentTrackName(audioSource.name);
                 objectUrl = URL.createObjectURL(audioSource);
                 setOriginalAudioUrl(objectUrl); // Store the original URL
                 audio.src = objectUrl;
                 console.log("Audio source set to uploaded file:", audioSource.name);
             } else if (typeof audioSource === 'string') {
                 // Assuming Jamendo URL - need CORS proxy potentially
                 // For now, directly set src. Browser might block without CORS.
                  try {
                       // Fetch the audio as a blob to bypass potential CORS issues *if* the server allows it
                       // NOTE: This requires Jamendo (or a proxy) to send CORS headers for audio files.
                       // If Jamendo doesn't allow direct fetching like this, a backend proxy is needed.
                       console.log(`Fetching Jamendo track: ${audioSource}`);
                       const response = await fetch(audioSource);
                       if (!response.ok) {
                           throw new Error(`HTTP error! status: ${response.status}`);
                       }
                       const blob = await response.blob();
                       objectUrl = URL.createObjectURL(blob);
                       setOriginalAudioUrl(objectUrl); // Store the original URL (from fetched blob)
                       audio.src = objectUrl;
                       // Try to get track name (e.g., from URL or API data if available)
                       setCurrentTrackName(audioSource.split('/').pop()?.split('?')[0] || "Jamendo Track"); // Basic name extraction
                       console.log("Audio source set to Jamendo track (fetched as blob).");

                  } catch (error) {
                      console.error("Error fetching Jamendo track:", error);
                      toast.error("Failed to load Jamendo track. CORS or network issue?");
                      setAudioSource(null); // Reset source on error
                      setOriginalAudioUrl(null);
                      setCurrentTrackName(undefined);
                      setIsAudioReady(false);
                      return; // Stop further execution
                  }

             } else {
                 // Reset if source is null
                 audio.src = "";
                 setOriginalAudioUrl(null);
                 setCurrentTrackName(undefined);
                 setIsAudioReady(false);
                 console.log("Audio source cleared.");
             }
        };

        setupAudio();

        // Cleanup: Revoke Blob URL when component unmounts or source changes
        return () => {
             let revokedOriginal = false;
             let revokedRemixed = false;
            if (objectUrl && objectUrl !== originalAudioUrl) { // Revoke intermediate URL if different from final state
                URL.revokeObjectURL(objectUrl);
                 console.log("Revoked intermediate Blob URL:", objectUrl);
            }
             if (originalAudioUrl) {
                  URL.revokeObjectURL(originalAudioUrl);
                   console.log("Revoked original Blob URL on cleanup/change:", originalAudioUrl);
                  revokedOriginal = true;
             }
             if (remixedAudioUrl) {
                  URL.revokeObjectURL(remixedAudioUrl);
                   console.log("Revoked remixed Blob URL on cleanup/change:", remixedAudioUrl);
                  revokedRemixed = true;
             }
             // Reset state URLs if they were revoked here
             if(revokedOriginal) setOriginalAudioUrl(null);
             if(revokedRemixed) setRemixedAudioUrl(null);
        };
    }, [audioSource]); // Rerun only when audioSource identity changes


    // Effect to listen to audio element events
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
        const handleLoadedMetadata = () => {
            console.log("Metadata loaded. Duration:", audio.duration);
            // Check if duration is valid and finite
            if (audio.duration && Number.isFinite(audio.duration)) {
                setDuration(audio.duration);
            } else {
                 console.warn("Invalid duration received:", audio.duration);
                 // Optionally try reloading or show error? For now, just keep old duration or 0.
                 // setDuration(0);
                 setIsAudioReady(false); // Consider it not ready if duration is bad
            }
            // Don't set isAudioReady here, wait for canplaythrough
        };
         const handleCanPlayThrough = () => {
             console.log("Audio can play through.");
              // Double check duration validity here as well
             if (audio.duration && Number.isFinite(audio.duration)) {
                 setIsAudioReady(true);
             } else {
                  console.warn("Canplaythrough fired but duration is invalid:", audio.duration);
                  setIsAudioReady(false);
             }
         };
         const handleWaiting = () => {
             console.log("Audio waiting for data...");
             setIsAudioReady(false); // Mark as not ready if buffering
         };
        const handleEnded = () => {
            console.log("Audio ended.");
            setIsPlaying(false);
             // Set current time exactly to duration if valid
            setCurrentTime(audio.duration && Number.isFinite(audio.duration) ? audio.duration : 0);
        };
        const handleError = (e: Event) => {
            console.error("Audio playback error:", audio.error);
            toast.error(`Audio Error: ${audio.error?.message || 'Unknown error'}`);
            setIsPlaying(false);
            setIsAudioReady(false);
            setDuration(0); // Reset duration on error
            setCurrentTime(0);
        };
         // Handle stalled event - might indicate network issues during streaming
         const handleStalled = () => {
             console.warn("Audio stalled. Possible network issue.");
             setIsAudioReady(false); // Assume not ready if stalled
         };

        audio.addEventListener("timeupdate", handleTimeUpdate);
        audio.addEventListener("loadedmetadata", handleLoadedMetadata);
         audio.addEventListener("canplaythrough", handleCanPlayThrough);
         audio.addEventListener("waiting", handleWaiting);
        audio.addEventListener("ended", handleEnded);
        audio.addEventListener("error", handleError);
         audio.addEventListener("stalled", handleStalled);

        // Request load if src is set but nothing's loaded yet
        if(audio.src && audio.readyState < 1) { // HAVE_NOTHING
            console.log("Requesting audio load...");
            audio.load();
        }


        return () => {
            audio.removeEventListener("timeupdate", handleTimeUpdate);
            audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
             audio.removeEventListener("canplaythrough", handleCanPlayThrough);
             audio.removeEventListener("waiting", handleWaiting);
            audio.removeEventListener("ended", handleEnded);
            audio.removeEventListener("error", handleError);
             audio.removeEventListener("stalled", handleStalled);
        };
    }, []); // Run only once on mount


    // ---- Playback Controls ----
     // Define ensureAudioContext within Index or pass it down if needed elsewhere
     const ensureAudioContextForVisualizer = useCallback(async (): Promise<AudioContext | null> => {
       if (audioContextRef.current && audioContextRef.current.state === 'running') {
         return audioContextRef.current;
       }
       if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
         try { await audioContextRef.current.resume(); console.log("AudioContext resumed by Index."); return audioContextRef.current; } catch (e) { console.error("Index failed to resume context", e); return null;}
       }
       // If visualizer hasn't created it yet, Index probably shouldn't either.
       // Let the visualizer handle creation.
       console.log("Index: AudioContext not ready or suspended, visualizer should handle it.");
       return audioContextRef.current; // Return current (possibly null or suspended) context
     }, []);


    const handlePlayPause = useCallback(async () => {
        const audio = audioRef.current;
        if (!audio || !isAudioReady) {
            console.warn("Play/Pause ignored: Audio not ready or element missing.");
             if (audio && audio.src && !isAudioReady && audio.readyState < 3) {
                 console.log("Attempting to load audio on play request...");
                 audio.load();
             }
            return;
        }

        try {
            if (isPlaying) {
                audio.pause();
                 console.log("Audio paused.");
            } else {
                 // Ensure visualizer context is running before playing
                  await ensureAudioContextForVisualizer(); // Wait for resume attempt
                  // Check state again after potential resume
                  if (audioContextRef.current && audioContextRef.current.state !== 'running') {
                      toast.error("Audio context failed to start. Cannot play with visualizer.");
                      console.error("AudioContext not running after resume attempt.");
                      return; // Don't play if context isn't running
                  }
                await audio.play();
                 console.log("Audio playing...");
            }
            setIsPlaying(!isPlaying);
        } catch (error) {
            console.error("Error during play/pause:", error);
            toast.error(`Playback Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
            setIsPlaying(false);
        }
    }, [isPlaying, isAudioReady, ensureAudioContextForVisualizer]); // Added dependency


    const handleSeek = (value: number) => {
        const audio = audioRef.current;
         // Allow seeking even if not fully 'ready' (canplaythrough), but only if duration is known
        if (audio && duration > 0) {
            const newTime = Math.max(0, Math.min(value, duration));
            audio.currentTime = newTime;
            setCurrentTime(newTime);
        }
    };


    // ---- View Navigation ----

    const handleRemixClick = () => {
      setCurrentView("remix");
      setIsVisualizerFullscreen(false); // Ensure fullscreen is off when going to Remix
    };

    // Keep this function but remove the automatic fullscreen set
    const handleVisualizerClick = () => {
      setCurrentView("visualizer");
      // setIsVisualizerFullscreen(true); // REMOVED: No longer auto-fullscreen
    };

    const handleBackToHome = () => {
      setCurrentView("home");
       setIsVisualizerFullscreen(false); // Ensure fullscreen is off when going Home
      setAudioSource(null);
    };

     // Toggle function remains the same
     const toggleVisualizerFullscreen = () => {
         setIsVisualizerFullscreen(prev => !prev);
     };


     // ---- Remix Logic ----

     const handleStartRemix = () => {
         setIsRemixing(true);
         // Consider pausing playback during intensive processing
          if (isPlaying && audioRef.current) {
               audioRef.current.pause();
               // Note: We don't set isPlaying to false here intentionally,
               // so it resumes if processing finishes quickly. Adjust if needed.
               console.log("Paused audio for remixing.");
          }
     };

     const handleRemixComplete = (newRemixedUrl: string | null) => {
         const wasPlayingBeforeRemix = isPlaying; // Capture state before processing finishes
         setIsRemixing(false);
          if (remixedAudioUrl) {
               URL.revokeObjectURL(remixedAudioUrl);
               console.log("Revoked previous remixed URL:", remixedAudioUrl);
          }
         setRemixedAudioUrl(newRemixedUrl);

         if (newRemixedUrl) {
             toast.success("Audio effects applied!");
              // Automatically switch to the remixed version after processing
              handleAudioVersionToggle('remixed', wasPlayingBeforeRemix); // Pass original playing state
         } else {
             toast.error("Audio processing failed.");
              // If processing failed, attempt to resume original if it was playing
              if (wasPlayingBeforeRemix && audioRef.current && !isPlaying) {
                   handlePlayPause(); // Try to play again
              }
         }
     };

      // Define handler for RemixControls to update EQ state in Index
      const handleEqChange = (levels: { bass: number; mid: number; treble: number }) => {
          setBassLevel(levels.bass);
          setMidLevel(levels.mid);
          setTrebleLevel(levels.treble);
      };


     // Modified to optionally resume playback after toggle
     const handleAudioVersionToggle = (version: 'original' | 'remixed', resumePlayback = false) => {
         const audio = audioRef.current;
         if (!audio || (!originalAudioUrl && version === 'original') || (!remixedAudioUrl && version === 'remixed')) {
             console.warn("Cannot toggle audio version: Source missing.");
             return;
         }

         const targetUrl = version === 'remixed' ? remixedAudioUrl : originalAudioUrl;

         if (audio.src !== targetUrl) {
              console.log(`Switching audio to: ${version} (${targetUrl})`);
             // Keep track if it should resume *after* loading
             const shouldResume = resumePlayback || isPlaying;
             audio.pause();
             setIsPlaying(false);
             audio.src = targetUrl!;
             audio.load();
             setIsAudioReady(false);
             setCurrentTime(0);

             if (shouldResume) {
                  let resumed = false; // Flag to prevent multiple plays
                 const playWhenReady = () => {
                     // Check isAudioReady state which is set by the 'canplaythrough' listener
                     if (isAudioReady && !resumed) {
                          resumed = true;
                         console.log("Attempting to resume playback after version toggle...");
                         handlePlayPause(); // Use the safe play/pause handler
                         audio.removeEventListener('canplaythrough', playWhenReady);
                          clearTimeout(fallbackTimeout); // Clear fallback if this works
                     }
                 };
                  // Add listener before potentially starting load
                 audio.addEventListener('canplaythrough', playWhenReady);

                  // Fallback timeout in case canplaythrough doesn't fire
                  const fallbackTimeout = setTimeout(() => {
                      audio.removeEventListener('canplaythrough', playWhenReady);
                       if (!isPlaying && !resumed) { // Try playing only if not already started
                            resumed = true;
                            console.log("Fallback: Attempting to resume playback after timeout...");
                            handlePlayPause();
                       }
                  }, 3000); // 3 second timeout
             }
         } else {
              console.log(`Audio already set to: ${version}`);
              // If already on the correct version and playback should resume, just play
              if (resumePlayback && !isPlaying && isAudioReady) {
                  handlePlayPause();
              }
         }
     };


      // ---- Jamendo Integration ----
    const handleJamendoTrackSelect = (trackUrl: string | null, trackName?: string) => {
        if (trackUrl) {
            console.log("Jamendo track selected:", trackUrl);
             setCurrentTrackName(trackName || trackUrl.split('/').pop()?.split('?')[0] || "Jamendo Track");
            setAudioSource(trackUrl); // Set source, triggers useEffect for loading
             if (currentView === 'visualizer') {
                  // REMOVED: No longer auto-fullscreen
                  // setIsVisualizerFullscreen(true);
             }
        } else {
             console.log("Jamendo track selection cleared or failed.");
        }
    };

    // ---- Send to Visualizer ----
     const handleSendToVisualizer = async () => { // Make async
         const audio = audioRef.current;
         if (!audio || !audio.src) {
             toast.error("No audio loaded to visualize.");
             return;
         }
          // Ensure context is active before switching view
          await ensureAudioContextForVisualizer();

         setCurrentView("visualizer");
         // REMOVED: No longer auto-fullscreen
         // setIsVisualizerFullscreen(true);

         // If playing, ensure context stays running (already handled by ensureAudioContext)
         // If paused, keep paused.
         // If not ready, it will load in the new view.
     };


  return (
    <>
      <Navbar />
      <FloatingParticles />

      <div className="min-h-screen bg-gradient-to-br from-background via-background to-background/95">
        {/* Home View - Hero Blocks */}
        {currentView === "home" && (
          <main className="relative pt-24 pb-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-16 space-y-4 animate-fade-in">
                <h1 className="text-5xl md:text-7xl font-black bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                  Welcome to Rythmix
                </h1>
                <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto">
                  Choose your creative path: apply audio effects or visualize frequencies in real-time
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-8 animate-scale-in">
                <HeroBlock
                  emoji="🎛️"
                  title="Audio Effects "
                  description="Upload or select tracks and apply effects like tempo change, pitch shift, reverse, and basic EQ."
                  ctaText="Apply Effects"
                  onCtaClick={handleRemixClick}
                  gradient="bg-gradient-to-br from-primary/5 via-secondary/5 to-background"
                >
                  <WaveformSVG className="group-hover:opacity-40 transition-opacity" />
                </HeroBlock>
                <HeroBlock
                  emoji="📊"
                  title="Frequency Light Show"
                  description="Experience real-time audio visualization that transforms your sound into mesmerizing animated frequency art."
                  ctaText="Visualize Sound"
                  onCtaClick={handleVisualizerClick}
                  gradient="bg-gradient-to-br from-accent/5 via-primary/5 to-background"
                >
                  <WaveformSVG className="group-hover:opacity-40 transition-opacity" />
                </HeroBlock>
              </div>
            </div>
          </main>
        )}

        {/* Remix/Effects View */}
        {currentView === "remix" && (
          <main className="relative pt-24 pb-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-8">
              <button
                onClick={handleBackToHome}
                className="text-sm text-muted-foreground hover:text-primary transition-colors mb-4 inline-block"
              >
                ← Back to Home
              </button>
              <div className="text-center space-y-4">
                <h1 className="text-4xl md:text-6xl font-black bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                  🎛️ Audio Effects Lab
                </h1>
                <p className="text-lg text-muted-foreground italic">
                  Shape your sound. Experiment freely.
                </p>
              </div>

                {/* Jamendo Search */}
                <JamendoTrackSearch onTrackSelect={handleJamendoTrackSelect} />

              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-6">
                  <RemixUploadSection
                    onFileSelect={(file) => setAudioSource(file)} // Set source directly
                    currentFileName={currentTrackName}
                  />
                  
                  <RemixControls
                     originalAudioFile={audioSource instanceof File ? audioSource : null} // Pass only if it's a File
                     isRemixing={isRemixing}
                     onStartRemix={handleStartRemix}
                     onRemixComplete={handleRemixComplete}
                     onEqChange={handleEqChange} // Pass handler to update parent state
                     initialBassLevel={bassLevel} // Pass current levels down
                     initialMidLevel={midLevel}
                     initialTrebleLevel={trebleLevel}
                  />
                </div>
                <div className="lg:col-span-2 space-y-6">
                  {audioSource && ( // Show timeline etc. if *any* source is loaded
                    <>
                      <TimelineEditor
                        currentTime={currentTime}
                        duration={duration}
                      />
                      <RemixPlayback
                        isPlaying={isPlaying}
                        onPlayPause={handlePlayPause}
                        currentTime={currentTime}
                        duration={duration}
                        onSeek={handleSeek}
                        isAudioReady={isAudioReady}
                         onToggleVersion={handleAudioVersionToggle}
                         hasRemix={!!remixedAudioUrl}
                         bassLevel={bassLevel} // Pass EQ levels for display
                         midLevel={midLevel}
                         trebleLevel={trebleLevel}
                         audioElementRef={audioRef} // Pass audio ref for volume control
                      />
                      <RemixExport onSendToVisualizer={handleSendToVisualizer} />
                    </>
                  )}
                </div>
              </div>
            </div>
          </main>
        )}

        {/* Visualizer View */}
        {currentView === "visualizer" && (
          <main className={`relative pt-24 pb-12 transition-all duration-300 ${isVisualizerFullscreen ? 'p-0' : 'px-4 sm:px-6 lg:px-8'}`}>
            {/* Container div needed for positioning when not fullscreen */}
            <div className={`${isVisualizerFullscreen ? 'w-full h-full' : 'max-w-6xl mx-auto space-y-8'}`}>
               {/* Back Button - Conditionally Rendered */}
               {!isVisualizerFullscreen && (
                   <button
                       onClick={handleBackToHome}
                       className="text-sm text-muted-foreground hover:text-primary transition-colors mb-4 inline-block"
                   >
                       ← Back to Home
                   </button>
               )}
               {/* Header - Conditionally Rendered */}
              {!isVisualizerFullscreen && (
                  <div className="text-center space-y-4">
                      <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                      📊 Frequency Show
                      </h1>
                      <p className="text-lg text-muted-foreground">
                      Upload or select audio to see the visualization
                      </p>
                  </div>
              )}
              {/* Visualizer occupies its container */}
              <AudioVisualizer
                audioElement={audioRef.current}
                isPlaying={isPlaying}
                mode={visualizationMode}
                isFullscreen={isVisualizerFullscreen}
                onToggleFullscreen={toggleVisualizerFullscreen}
                audioContextRef={audioContextRef}
              />
               {/* Controls below visualizer - Conditionally Rendered */}
              {!isVisualizerFullscreen && (
                  <>
                      <JamendoTrackSearch onTrackSelect={handleJamendoTrackSelect} />
                      <AudioUploader
                          onFileSelect={(file) => setAudioSource(file)}
                          currentFileName={currentTrackName}
                      />
                     {audioSource && (
                         <div className="grid md:grid-cols-2 gap-6">
                         <AudioControls
                             isPlaying={isPlaying}
                             onPlayPause={handlePlayPause}
                             currentTime={currentTime}
                             duration={duration}
                             onSeek={handleSeek}
                             isAudioReady={isAudioReady}
                         />
                         <VisualizationModeSelector
                             currentMode={visualizationMode}
                             onModeChange={setVisualizationMode}
                         />
                         </div>
                     )}
                  </>
              )}
            </div>
          </main>
        )}
      </div>

       <audio ref={audioRef} crossOrigin="anonymous" /> {/* Added crossOrigin */}

      <Footer />
    </>
  );
};

export default Index;

