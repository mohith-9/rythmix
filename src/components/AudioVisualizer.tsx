import { useEffect, useRef, useState, useCallback } from "react"; // Import useCallback
import { VisualizationMode } from "@/components/VisualizationModeSelector"; // Corrected import path
import { Button } from "@/components/ui/button"; // Corrected import path
import { X } from "lucide-react";
import { toast } from "sonner";

interface AudioVisualizerProps {
  audioElement: HTMLAudioElement | null;
  isPlaying: boolean;
  mode: VisualizationMode;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const AudioVisualizer = ({
  audioElement,
  isPlaying,
  mode,
  isFullscreen,
  onToggleFullscreen,
}: AudioVisualizerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>();
  const analyserRef = useRef<AnalyserNode>();
  const dataArrayRef = useRef<Uint8Array>();
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [isAnalyserSetup, setIsAnalyserSetup] = useState(false);
  // Ref to track cancellation, preventing state updates after cleanup
  const isCancelledRef = useRef(false);

  // Function to initialize or resume AudioContext
  const ensureAudioContext = useCallback(async (): Promise<AudioContext | null> => {
     // Check cancellation flag
     if (isCancelledRef.current) return null;

    if (audioContextRef.current && audioContextRef.current.state === 'running') {
      return audioContextRef.current;
    }

    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      try {
        await audioContextRef.current.resume();
         if (isCancelledRef.current) return null; // Check again after await
        console.log("AudioContext resumed.");
        return audioContextRef.current;
      } catch (error) {
        console.error("Error resuming suspended AudioContext:", error);
        if (!isCancelledRef.current) { // Only toast if not cancelled
             toast.error("Could not resume audio. Please interact with the page.");
        }
        return null; // Return null if resume fails
      }
    }

    // If context doesn't exist or is closed, try creating a new one
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
        if (!isCancelledRef.current) toast.error("Web Audio API is not supported in this browser.");
      console.error("Web Audio API not supported.");
      return null;
    }
    try {
      const newContext = new AudioContextClass();
       if (isCancelledRef.current) { // If cancelled while creating, close immediately
            newContext.close();
            return null;
       }
      console.log("New AudioContext created. State:", newContext.state);
      audioContextRef.current = newContext;
      // It might start suspended, try resuming immediately
      if (newContext.state === 'suspended') {
           await newContext.resume();
            if (isCancelledRef.current) return null; // Check again after await
           console.log("Newly created AudioContext resumed.");
      }
      return newContext;
    } catch (error) {
        if (!isCancelledRef.current) toast.error("Failed to create AudioContext.");
      console.error("Error creating AudioContext:", error);
      audioContextRef.current = null; // Ensure ref is null on failure
      return null;
    }
  }, []); // useCallback ensures this function has a stable identity

  // Setup AudioContext and Analyser - Refined
  useEffect(() => {
     // Reset cancellation flag at the start of the effect
     isCancelledRef.current = false;

    const setupAnalyser = async () => {
        if (!audioElement) {
            console.log("No audio element, skipping analyser setup.");
            if(isAnalyserSetup) setIsAnalyserSetup(false);
            return;
        }

        const audioContext = await ensureAudioContext();
        if (!audioContext || isCancelledRef.current) { // Check flag
             console.log("AudioContext not available or setup cancelled during setup.");
             setIsAnalyserSetup(false);
             return;
        }

        console.log("Setting up analyser nodes...");

      try {
        // Ensure analyser exists for this context
        if (!analyserRef.current) {
            analyserRef.current = audioContext.createAnalyser();
            analyserRef.current.fftSize = 256;
            const bufferLength = analyserRef.current.frequencyBinCount;
            // Initialize dataArrayRef only if analyser is newly created or buffer length mismatch
            if (!dataArrayRef.current || dataArrayRef.current.length !== bufferLength) {
                dataArrayRef.current = new Uint8Array(bufferLength);
                console.log("AnalyserNode created/DataArray updated. BufferLength:", bufferLength);
            }
        }

        // Ensure source node exists and is correct
         if (!sourceNodeRef.current || sourceNodeRef.current.mediaElement !== audioElement) {
             if (sourceNodeRef.current) {
                 try { sourceNodeRef.current.disconnect(); } catch (e) {}
             }
             sourceNodeRef.current = audioContext.createMediaElementSource(audioElement);
             console.log("MediaElementSourceNode created/updated.");
         }

        // Reconnect nodes
        const source = sourceNodeRef.current;
        const analyser = analyserRef.current;
        const destination = audioContext.destination;

         try { source.disconnect(); } catch (e) {}
         try { analyser.disconnect(); } catch (e) {}

         source.connect(analyser);
         analyser.connect(destination);

        console.log("Audio nodes reconnected: Source -> Analyser -> Destination");
        if (!isCancelledRef.current) { // Final check before state update
            setIsAnalyserSetup(true);
        }

      } catch (error) {
        console.error("Error setting up audio analyser nodes:", error);
         if (!isCancelledRef.current) {
            toast.error("Failed to initialize audio analyser connection.");
            setIsAnalyserSetup(false);
         }
      }
    };

    if (audioElement && !isAnalyserSetup) {
        setupAnalyser();
    } else if (!audioElement && isAnalyserSetup) {
         console.log("Audio element removed, resetting isAnalyserSetup.");
         setIsAnalyserSetup(false);
         // Disconnect source immediately if element removed
          if (sourceNodeRef.current) {
              try { sourceNodeRef.current.disconnect(); } catch(e) {}
              sourceNodeRef.current = null;
          }
    }

    // Cleanup function
    return () => {
        isCancelledRef.current = true; // Set cancellation flag
         console.log("Running analyser setup cleanup...");
         if (animationRef.current) {
             cancelAnimationFrame(animationRef.current);
             animationRef.current = undefined;
         }

         // Don't disconnect here, let the unmount effect handle final cleanup
         // Avoids potential race conditions if setup is running concurrently
    };
  }, [audioElement, isAnalyserSetup, ensureAudioContext]);

   // Effect specifically for closing AudioContext on component unmount
   useEffect(() => {
       const contextToClose = audioContextRef.current; // Capture context on mount
       return () => {
           // This function runs only when the component finally unmounts
           console.log("AudioVisualizer Component unmounting. Closing AudioContext.");
           if (contextToClose && contextToClose.state !== 'closed') {
               contextToClose.close()
                   .then(() => console.log("AudioContext closed successfully on unmount."))
                   .catch(e => console.error("Error closing AudioContext on unmount:", e));
           }
           // Clear all related refs on unmount
           audioContextRef.current = null;
           sourceNodeRef.current = null;
           analyserRef.current = undefined;
           dataArrayRef.current = undefined; // Clear data array too
           isCancelledRef.current = true; // Ensure flag is set on unmount
       };
   }, []); // Empty dependency array


  // Handle canvas resize
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (canvas && container) {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    }
  }, []);

  // Resize on mount, fullscreen change, and window resize
  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    let timeoutId: number | undefined;
    if (typeof isFullscreen === 'boolean') {
        timeoutId = window.setTimeout(resizeCanvas, 150); // Slightly longer delay
    }
    return () => {
        window.removeEventListener('resize', resizeCanvas);
        if (timeoutId !== undefined) {
             clearTimeout(timeoutId);
        }
    };
  }, [isFullscreen, resizeCanvas]);


  // Drawing loop
  useEffect(() => {
     if (animationRef.current) {
       cancelAnimationFrame(animationRef.current);
       animationRef.current = undefined;
     }

     // Added checks for refs being potentially undefined
    if (!isPlaying || !isAnalyserSetup || !canvasRef.current || !analyserRef.current || !dataArrayRef.current || !audioContextRef.current || audioContextRef.current.state !== 'running') {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (ctx && canvas) {
            ctx.fillStyle = "rgba(15, 15, 25, 0.1)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        return; // Stop if not ready
    }

    console.log("Starting draw loop...");

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Local variables for refs used in the loop
    const analyser = analyserRef.current;
    const dataArray = dataArrayRef.current; // Get the ref's current value

    // Check dataArray again just in case
    if (!dataArray) {
        console.error("dataArrayRef.current is unexpectedly undefined in draw loop start.");
        return;
    }

    const bufferLength = analyser.frequencyBinCount;

    // Check consistency again
    if (dataArray.length !== bufferLength) {
         console.warn(`Draw loop: Data array length (${dataArray.length}) mismatch analyser (${bufferLength}). Recreating.`);
         dataArrayRef.current = new Uint8Array(bufferLength);
         // Skip this frame, will restart on next effect run if state changes
         return;
    }


    const draw = () => {
      // Check refs inside the loop's closure
      const currentAnalyser = analyserRef.current;
      const currentDataArray = dataArrayRef.current;

      if (!currentAnalyser || !currentDataArray || isCancelledRef.current) {
            console.warn("Draw loop cancelled or refs became invalid.");
            // Don't request next frame if cancelled or refs lost
            animationRef.current = undefined;
            return;
      }

      animationRef.current = requestAnimationFrame(draw); // Request next frame first


      // --- Get Data ---
      try {
            if (mode === 'waveform') {
                currentAnalyser.getByteTimeDomainData(currentDataArray);
            } else {
                currentAnalyser.getByteFrequencyData(currentDataArray);
            }
      } catch (error) {
           console.error("Error getting analyser data:", error);
            cancelAnimationFrame(animationRef.current!);
            animationRef.current = undefined;
            if (!isCancelledRef.current) {
                setIsAnalyserSetup(false);
                toast.error("Audio analyser failed. Please try reloading the track.");
            }
           return;
      }

      // --- Clear Canvas ---
      // Ensure canvas hasn't become null (unlikely but possible)
      if (!canvasRef.current) return;
      ctx.fillStyle = "rgba(15, 15, 25, 0.2)";
      ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height); // Use current canvas dimensions
      ctx.shadowBlur = 0;

      // --- Draw Visualization ---
       try {
           switch (mode) {
               case "bars":
               drawBars(ctx, canvasRef.current, currentDataArray, bufferLength);
               break;
               case "waveform":
               drawWaveform(ctx, canvasRef.current, currentDataArray, bufferLength);
               break;
               case "circular":
               drawCircular(ctx, canvasRef.current, currentDataArray, bufferLength);
               break;
               case "particles":
               drawParticles(ctx, canvasRef.current, currentDataArray, bufferLength);
               break;
           }
       } catch (error) {
           console.error(`Error during draw function for mode "${mode}":`, error);
           // Don't stop the loop for draw errors, just log
       }

    };

    draw(); // Start the loop

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = undefined;
      }
       console.log("Draw loop effect cleanup.");
    };
  }, [isPlaying, mode, isAnalyserSetup, ensureAudioContext]);


  // --- Drawing Functions (Explicitly pass dataArray) ---
  const drawBars = (
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    dataArray: Uint8Array, // Added explicit parameter
    bufferLength: number
  ) => {
     const totalBarWidth = canvas.width * 0.8;
     const gapWidth = 1;
     const numBars = Math.floor(bufferLength * 0.8);
     const barWidth = Math.max(1, (totalBarWidth - (numBars - 1) * gapWidth) / numBars);
     const startX = (canvas.width - (numBars * barWidth + (numBars - 1) * gapWidth)) / 2;
    let x = startX;
    ctx.shadowBlur = 5;
    for (let i = 0; i < numBars; i++) {
        const barHeight = Math.max(1, (dataArray[i] / 255) * canvas.height * 0.8);
        const hue = (i / numBars) * 360;
        const gradient = ctx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
        gradient.addColorStop(0, `hsl(${hue}, 100%, 60%)`);
        gradient.addColorStop(1, `hsl(${hue}, 100%, 40%)`);
        ctx.fillStyle = gradient;
        ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + gapWidth;
    }
     ctx.shadowBlur = 0;
  };

  const drawWaveform = (
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    dataArray: Uint8Array, // Added explicit parameter
    bufferLength: number
  ) => {
    ctx.lineWidth = isFullscreen ? 3 : 2;
    ctx.strokeStyle = "hsl(180, 100%, 50%)";
    ctx.shadowBlur = 10;
    ctx.shadowColor = "hsl(180, 100%, 50%)";
    ctx.beginPath();
    const sliceWidth = canvas.width / bufferLength;
    let x = 0;
    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] / 128.0;
      const y = (v * canvas.height) / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      x += sliceWidth;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  };

   const drawCircular = (
       ctx: CanvasRenderingContext2D,
       canvas: HTMLCanvasElement,
       dataArray: Uint8Array, // Added explicit parameter
       bufferLength: number
   ) => {
       const centerX = canvas.width / 2;
       const centerY = canvas.height / 2;
       const maxRadius = Math.min(centerX, centerY);
       const baseRadius = Math.max(30, maxRadius * 0.3);
       const amplitudeScale = Math.max(30, maxRadius * 0.5);
       const numSegments = Math.floor(bufferLength * 0.7);
       ctx.lineWidth = 2;
       ctx.shadowBlur = 8;
       for (let i = 0; i < numSegments; i++) {
           const angle = (i / numSegments) * Math.PI * 2 - Math.PI / 2;
           const amplitude = (dataArray[i] / 255) * amplitudeScale;
           const radius = baseRadius + amplitude;
           const x1 = centerX + Math.cos(angle) * baseRadius;
           const y1 = centerY + Math.sin(angle) * baseRadius;
           const x2 = centerX + Math.cos(angle) * radius;
           const y2 = centerY + Math.sin(angle) * radius;
           const hue = (i / numSegments) * 360;
           ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
           ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
           ctx.beginPath();
           ctx.moveTo(x1, y1);
           ctx.lineTo(x2, y2);
           ctx.stroke();
       }
        ctx.shadowBlur = 0;
   };


  const drawParticles = (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      dataArray: Uint8Array, // Added explicit parameter
      bufferLength: number
  ) => {
      const particles = Math.floor(bufferLength / 10);
      const maxSize = Math.max(5, Math.min(canvas.width, canvas.height) * 0.05);
      for (let i = 0; i < particles; i++) {
          const dataIndex = i * 10;
          const amplitude = dataArray[dataIndex] / 255;
          if (amplitude > 0.5) {
              const x = Math.random() * canvas.width;
              const y = Math.random() * canvas.height;
              const size = Math.max(2, amplitude * maxSize);
              const hue = (i / particles) * 360;
              const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
              gradient.addColorStop(0, `hsla(${hue}, 100%, 70%, ${amplitude * 0.8})`);
              gradient.addColorStop(0.5, `hsla(${hue}, 100%, 60%, ${amplitude * 0.4})`);
              gradient.addColorStop(1, `hsla(${hue}, 100%, 50%, 0)`);
              ctx.fillStyle = gradient;
              ctx.beginPath();
              ctx.arc(x, y, size, 0, Math.PI * 2);
              ctx.fill();
          }
      }
  };

  return (
    <div
      ref={containerRef}
      className={`relative glass rounded-2xl p-0 overflow-hidden transition-all duration-300 ease-in-out ${
        isFullscreen
          ? 'fixed inset-0 z-[60] rounded-none border-none m-0 w-screen h-screen bg-background'
          : 'h-[400px] m-4 border border-border'
      }`}
    >
      {isFullscreen && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleFullscreen}
          className="absolute top-4 right-4 z-[70] text-white bg-black/30 hover:bg-black/50"
          aria-label="Close fullscreen visualizer"
        >
          <X className="w-6 h-6" />
        </Button>
      )}
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
      />
    </div>
  );
};

