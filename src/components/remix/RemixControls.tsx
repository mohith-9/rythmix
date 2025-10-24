import { useState, useEffect, useCallback } from "react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Wand2, RotateCcw, Loader2 } from "lucide-react";
import { toast } from "sonner";

// --- Web Audio Processing ---

// Type for processing parameters
interface AudioProcessParams {
  tempoFactor: number; // For playback rate change (affects pitch too)
  pitchShiftSemitones: number; // Note: Simple pitch shift via playbackRate affects tempo. True pitch shift is complex.
  reverse: boolean;
  loopStartPercent: number;
  loopEndPercent: number;
  genreStyle?: string; // Placeholder, actual AI styling needs backend/WASM
  // Basic EQ (Gain in dB) - Placeholder, more complex filtering needed for real EQ
  bassGainDb: number;
  midGainDb: number;
  trebleGainDb: number;
}

// Function to process audio using Web Audio API (Offline Context)
const processAudioWithWebAudio = async (
  audioFile: File,
  params: AudioProcessParams
): Promise<string> => {
  console.log("Starting Web Audio processing with params:", params);
  const audioContext = new AudioContext();

  try {
    const arrayBuffer = await audioFile.arrayBuffer();
    // Decode audio data
    const decodedBuffer = await audioContext.decodeAudioData(arrayBuffer);

    // --- Apply Modifications ---

    let processedBuffer = decodedBuffer; // Start with the original buffer

    // 1. Reversing (if requested) - Most intensive operation first
    if (params.reverse) {
        console.log("Applying reverse...");
        const numChannels = decodedBuffer.numberOfChannels;
        const reversedBuffer = audioContext.createBuffer(
            numChannels,
            decodedBuffer.length,
            decodedBuffer.sampleRate
        );
        for (let i = 0; i < numChannels; i++) {
            const channelData = decodedBuffer.getChannelData(i);
            const reversedChannelData = reversedBuffer.getChannelData(i);
            // Reverse the channel data array
            for(let j = 0; j < channelData.length; j++) {
                 reversedChannelData[j] = channelData[channelData.length - 1 - j];
            }
        }
        processedBuffer = reversedBuffer;
        console.log("Reverse applied.");
    }

    // --- Setup Offline Context for Playback Rate and Potential Effects ---
    // Calculate new duration based on tempo factor for the Offline context length
    // Note: Playback rate changes length. If we just change playbackRate on a normal source node,
    // the *perceived* duration changes, but the underlying buffer length doesn't.
    // For offline rendering *to a new buffer*, we need to render for the adjusted duration.
    // However, basic playbackRate adjustment *doesn't* create a new buffer of different length.
    // A true time-stretch algorithm (complex) would be needed to change tempo without pitch
    // and create a buffer of potentially different length.
    // We'll stick to simple playbackRate modification here which affects both tempo and pitch.
    // The OfflineAudioContext length will remain the original length.

    const offlineContext = new OfflineAudioContext(
      processedBuffer.numberOfChannels,
      processedBuffer.length, // Render the buffer at its current length
      processedBuffer.sampleRate
    );

    // Create source node
    const sourceNode = offlineContext.createBufferSource();
    sourceNode.buffer = processedBuffer;

    // 2. Playback Rate (Tempo & Pitch combined)
    // Map BPM (50-200) to playback rate (e.g., 0.5x to 2.0x, centered at 100 BPM = 1.0x)
    // Simple linear mapping: rate = bpm / 100
    const playbackRate = params.tempoFactor; // Directly use tempoFactor calculated from BPM
    sourceNode.playbackRate.value = playbackRate;
    console.log(`Setting playbackRate to: ${playbackRate}`);

    // --- Placeholder for Pitch Shift (independent of tempo) ---
    // True pitch shifting requires complex algorithms (e.g., Phase Vocoder) often implemented
    // in libraries or via backend. Simulating via playbackRate is already done above.
    console.warn("True pitch shifting (independent of tempo) is not implemented in this basic example.");


    // --- Placeholder for Looping ---
    // Looping segments in offline processing usually means extracting that segment and rendering only it.
    // Or for playback, it's handled by the <audio> element or BufferSourceNode loop properties.
    // We won't implement segment extraction here for simplicity.
    console.warn("Loop segment processing is not implemented in offline context. Loop controls will affect playback.");


    // --- Placeholder for EQ/Filters ---
    // Basic EQ using BiquadFilterNodes (example: Low Shelf for Bass, High Shelf for Treble)
    // Note: `midGainDb` would require a Peaking filter, more complex setup.
     let currentNode: AudioNode = sourceNode;

     if (params.bassGainDb !== 0) {
         const bassFilter = offlineContext.createBiquadFilter();
         bassFilter.type = "lowshelf";
         bassFilter.frequency.value = 250; // Example frequency for bass cutoff
         bassFilter.gain.value = params.bassGainDb;
         currentNode.connect(bassFilter);
         currentNode = bassFilter;
         console.log(`Applying bass filter with gain: ${params.bassGainDb} dB`);
     }

      if (params.trebleGainDb !== 0) {
         const trebleFilter = offlineContext.createBiquadFilter();
         trebleFilter.type = "highshelf";
         trebleFilter.frequency.value = 4000; // Example frequency for treble cutoff
         trebleFilter.gain.value = params.trebleGainDb;
         currentNode.connect(trebleFilter);
         currentNode = trebleFilter;
         console.log(`Applying treble filter with gain: ${params.trebleGainDb} dB`);
      }
      console.warn("Mid EQ filter not implemented in this basic example.");


     // Connect the last node in the chain to the destination
     currentNode.connect(offlineContext.destination);


    // --- Start rendering ---
    sourceNode.start(0);
    console.log("Starting offline rendering...");
    const renderedBuffer = await offlineContext.startRendering();
    console.log("Offline rendering complete.");

    // Convert the rendered AudioBuffer back to a Blob URL
    const wavBlob = bufferToWave(renderedBuffer);
    const blobUrl = URL.createObjectURL(wavBlob);
    console.log("Processed audio Blob URL created:", blobUrl);
    return blobUrl;

  } catch (error) {
    console.error("Error processing audio:", error);
    toast.error("Audio processing failed.");
    throw error; // Re-throw to be caught by the caller
  } finally {
     // Close the initial AudioContext used for decoding
     await audioContext.close();
  }
};

// Helper function to convert AudioBuffer to WAV Blob (Simplified)
// Source: Adapted from various examples online (e.g., https://russellgood.com/how-to-convert-audiobuffer-to-audio-file/)
function bufferToWave(abuffer: AudioBuffer): Blob {
    const numOfChan = abuffer.numberOfChannels;
    const length = abuffer.length * numOfChan * 2 + 44; // * 2 for 16-bit audio
    const buffer = new ArrayBuffer(length);
    const view = new DataView(buffer);
    const channels: Float32Array[] = [];
    let offset = 0;
    let pos = 0;

    // Helper function to write strings
    const writeString = (s: string) => {
        for (let i = 0; i < s.length; i++) {
            view.setUint8(pos++, s.charCodeAt(i));
        }
    };

    // Helper function to write Int16
    const floatTo16BitPCM = (output: DataView, offset: number, input: Float32Array) => {
        for (let i = 0; i < input.length; i++, offset += 2) {
            const s = Math.max(-1, Math.min(1, input[i]));
            output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        }
    };

    // Write WAV container
    writeString('RIFF'); // ChunkID
    view.setUint32(pos, length - 8, true); pos += 4; // ChunkSize
    writeString('WAVE'); // Format
    writeString('fmt '); // Subchunk1ID
    view.setUint32(pos, 16, true); pos += 4; // Subchunk1Size (16 for PCM)
    view.setUint16(pos, 1, true); pos += 2; // AudioFormat (1 for PCM)
    view.setUint16(pos, numOfChan, true); pos += 2; // NumChannels
    view.setUint32(pos, abuffer.sampleRate, true); pos += 4; // SampleRate
    view.setUint32(pos, abuffer.sampleRate * numOfChan * 2, true); pos += 4; // ByteRate
    view.setUint16(pos, numOfChan * 2, true); pos += 2; // BlockAlign
    view.setUint16(pos, 16, true); pos += 2; // BitsPerSample
    writeString('data'); // Subchunk2ID
    view.setUint32(pos, length - pos - 4, true); pos += 4; // Subchunk2Size

    // Write PCM samples
    for (let i = 0; i < numOfChan; i++) {
        channels.push(abuffer.getChannelData(i));
    }

    // Interleave channels and write data
    offset = pos; // Start of data chunk
    for (let i = 0; i < abuffer.length; i++) {
        for (let chan = 0; chan < numOfChan; chan++) {
            const sample = Math.max(-1, Math.min(1, channels[chan][i]));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
            offset += 2;
        }
    }

    return new Blob([buffer], { type: "audio/wav" });
}


// --- End Web Audio Processing ---


interface RemixControlsProps {
  originalAudioFile: File | null;
  isRemixing: boolean;
  onStartRemix: () => void;
  onRemixComplete: (remixedAudioUrl: string) => void;
}


export const RemixControls = ({
  originalAudioFile,
  isRemixing,
  onStartRemix,
  onRemixComplete,
}: RemixControlsProps) => {
  const [tempoBpm, setTempoBpm] = useState(100); // Store as BPM
  const [pitch, setPitch] = useState(0);
  const [reversed, setReversed] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState<string | undefined>(undefined);
  const [loopStart, setLoopStart] = useState(0);
  const [loopEnd, setLoopEnd] = useState(100);
   // EQ states (visual only for now, mapped to dB for potential processing)
   const [bassLevel, setBassLevel] = useState(50); // 0-100 scale
   const [midLevel, setMidLevel] = useState(50);   // 0-100 scale
   const [trebleLevel, setTrebleLevel] = useState(50); // 0-100 scale


  // Reset controls if the original file changes
  useEffect(() => {
    setTempoBpm(100);
    setPitch(0);
    setReversed(false);
    setSelectedGenre(undefined);
    setLoopStart(0);
    setLoopEnd(100);
     setBassLevel(50);
     setMidLevel(50);
     setTrebleLevel(50);
  }, [originalAudioFile]);

  const handleApplyRemix = async () => {
    if (!originalAudioFile) {
      toast.error("Please upload an audio file first.");
      return;
    }

    onStartRemix();
    toast.info("Applying audio effects... this might take a moment.");

     // Convert BPM to playbackRate factor (100 BPM = 1.0)
     const tempoFactor = tempoBpm / 100;

     // Map EQ levels (0-100) to gain in dB (e.g., -15dB to +15dB, centered at 50=0dB)
     const mapLevelToDb = (level: number) => ((level - 50) / 50) * 15;

    const params: AudioProcessParams = {
        tempoFactor: tempoFactor,
        pitchShiftSemitones: pitch, // Pass pitch, though effect is limited
        reverse: reversed,
        genreStyle: selectedGenre, // Pass genre, though effect is placeholder
        loopStartPercent: loopStart, // Pass loop points, though effect is placeholder
        loopEndPercent: loopEnd,
        bassGainDb: mapLevelToDb(bassLevel),
        midGainDb: mapLevelToDb(midLevel), // Mid filter not implemented yet
        trebleGainDb: mapLevelToDb(trebleLevel),
    };

    try {
      const remixedUrl = await processAudioWithWebAudio(originalAudioFile, params);
      onRemixComplete(remixedUrl);
      toast.success("Audio effects applied successfully!");

    } catch (error) {
      console.error("Audio processing failed:", error);
      // Toast error is handled inside processAudioWithWebAudio
      onRemixComplete(""); // Signal completion with empty URL on error
    }
  };

  // Map EQ slider values (0-100) to a display value (e.g., -15 to +15 dB)
  const displayDb = (level: number) => (((level - 50) / 50) * 15).toFixed(1);

  return (
    <div className="glass rounded-2xl p-6 space-y-6">
      <h2 className="text-2xl font-bold text-primary neon-text">Audio Effects</h2>

      {/* Tempo Slider */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-foreground">Tempo / Pitch</label>
          <span className="text-sm text-primary font-mono">{tempoBpm} BPM</span>
        </div>
         <Slider
           value={[tempoBpm]}
           onValueChange={(v) => setTempoBpm(v[0])}
           min={50} // e.g., 0.5x speed
           max={200} // e.g., 2.0x speed
           step={1}
           className="w-full"
           disabled={isRemixing}
         />
         <p className="text-xs text-muted-foreground text-center">Adjusts playback speed (also affects pitch).</p>
      </div>

       {/* Pitch Shift - Keep for UI consistency, but explain limitation */}
       <div className="space-y-3 opacity-50"> {/* Visually indicate limited functionality */}
         <div className="flex justify-between items-center">
           <label className="text-sm font-medium text-foreground">Pitch Shift (Independent)</label>
           <span className="text-sm text-primary font-mono">{pitch > 0 ? '+' : ''}{pitch} semitones</span>
         </div>
         <Slider
           value={[pitch]}
           onValueChange={(v) => setPitch(v[0])}
           min={-12}
           max={12}
           step={1}
           className="w-full"
           disabled // Disabled because it's not truly independent yet
         />
          <p className="text-xs text-muted-foreground text-center">Independent pitch shift requires advanced processing (not implemented).</p>
       </div>


      {/* Loop Segment Selector (Controls playback loop, not offline processing) */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">Loop Segment (Playback)</label>
        <div className="space-y-2">
           <div className="flex justify-between text-xs text-muted-foreground mb-1">
             <span>Start: {loopStart}%</span>
             <span>End: {loopEnd}%</span>
           </div>
          <Slider
            value={[loopStart, loopEnd]}
            onValueChange={(values) => {
              if (values[0] <= values[1]) { setLoopStart(values[0]); setLoopEnd(values[1]); }
              else { setLoopStart(values[1]); setLoopEnd(values[0]); }
            }}
            min={0} max={100} step={1} minStepsBetweenThumbs={5}
            disabled={isRemixing}
          />
           <p className="text-xs text-muted-foreground text-center">Defines loop points for playback component.</p>
        </div>
      </div>

      {/* Reverse Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-primary" />
          <label className="text-sm font-medium text-foreground">Reverse Audio</label>
        </div>
        <Switch checked={reversed} onCheckedChange={setReversed} disabled={isRemixing} />
      </div>

       {/* Basic EQ Controls */}
       <div className="space-y-4 pt-4 border-t border-border">
         <h3 className="text-sm font-semibold text-foreground">Basic EQ</h3>
         <div className="grid grid-cols-3 gap-4">
           {/* Bass */}
           <div className="space-y-2">
             <label className="text-xs text-muted-foreground">Bass</label>
             <Slider
               value={[bassLevel]}
               onValueChange={(v) => setBassLevel(v[0])}
               min={0} max={100} step={1}
               orientation="vertical" className="h-24 mx-auto"
               disabled={isRemixing}
             />
             <div className="text-xs text-center text-primary font-mono">{displayDb(bassLevel)} dB</div>
           </div>
           {/* Mid (Placeholder) */}
           <div className="space-y-2 opacity-50">
             <label className="text-xs text-muted-foreground">Mid</label>
             <Slider
               value={[midLevel]}
               onValueChange={(v) => setMidLevel(v[0])}
               min={0} max={100} step={1}
               orientation="vertical" className="h-24 mx-auto"
               disabled // Always disabled as it's not implemented
             />
             <div className="text-xs text-center text-primary font-mono">{displayDb(midLevel)} dB</div>
           </div>
           {/* Treble */}
           <div className="space-y-2">
             <label className="text-xs text-muted-foreground">Treble</label>
             <Slider
               value={[trebleLevel]}
               onValueChange={(v) => setTrebleLevel(v[0])}
               min={0} max={100} step={1}
               orientation="vertical" className="h-24 mx-auto"
               disabled={isRemixing}
             />
             <div className="text-xs text-center text-primary font-mono">{displayDb(trebleLevel)} dB</div>
           </div>
         </div>
          <p className="text-xs text-muted-foreground text-center">Applies simple shelf filters. Mid control is visual only.</p>
       </div>

      {/* Genre Style Dropdown (Placeholder for future AI) */}
      <div className="space-y-2 opacity-50"> {/* Visually indicate placeholder */}
        <label className="text-sm font-medium text-foreground">AI Genre Style (Future)</label>
        <Select value={selectedGenre} onValueChange={setSelectedGenre} disabled /* Always disabled */ >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a style" />
          </SelectTrigger>
          <SelectContent>
            {/* Options remain the same */}
            <SelectItem value="lofi">Lo-fi</SelectItem>
            <SelectItem value="trap">Trap</SelectItem>
            <SelectItem value="edm">EDM</SelectItem>
            <SelectItem value="house">House</SelectItem>
            <SelectItem value="dubstep">Dubstep</SelectItem>
            <SelectItem value="ambient">Ambient</SelectItem>
            <SelectItem value="cinematic">Cinematic</SelectItem>
            <SelectItem value="funk">Funk</SelectItem>
          </SelectContent>
        </Select>
         <p className="text-xs text-muted-foreground text-center">AI genre transformation requires backend processing (not implemented).</p>
      </div>

      {/* Apply Effects Button */}
      <Button
        onClick={handleApplyRemix}
        className="w-full bg-gradient-to-r from-primary via-secondary to-accent hover:opacity-90 transition-opacity"
        disabled={isRemixing || !originalAudioFile}
      >
        {isRemixing ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <Wand2 className="w-4 h-4 mr-2" />
        )}
        {isRemixing ? "Processing..." : "Apply Effects"}
      </Button>
    </div>
  );
};

