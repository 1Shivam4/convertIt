import { ChevronDown, RefreshCw, Volume2, Zap } from "lucide-react";

export default function Hero() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
      {/* Left Column: Hero Text */}
      <div className="lg:col-span-7 space-y-6 text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold uppercase tracking-wider">
          <Zap className="w-3.5 h-3.5" />
          <span>Fast &amp; Secure File Converter</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
          Convert Any File <span className="text-red-500">Instantly</span>
        </h1>

        <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl font-normal leading-relaxed">
          Drop a file and pick what to turn it into. ConvertIt handles 200+
          formats across documents, images, audio, video, archives and more —
          entirely private, fast, and straight from your browser.
        </p>
      </div>

      {/* Right Column: High-Tech Graphic (WAV -> MP3 illustration with glowing concentric circles) */}
      <div className="lg:col-span-5 relative flex items-center justify-center min-h-[260px] sm:min-h-[300px]">
        {/* Concentric Glow Rings */}
        <div className="absolute w-72 h-72 rounded-full border border-border animate-pulse-glow" />
        <div className="absolute w-56 h-56 rounded-full border border-red-500/10" />
        <div className="absolute w-40 h-40 rounded-full border border-red-500/20" />

        {/* Visual Conversion Flow Cards */}
        <div className="relative flex items-center gap-4 sm:gap-6 z-10">
          {/* Source Card: WAV */}
          <div className="bg-card border border-border rounded-2xl p-5 w-32 sm:w-36 flex flex-col items-center gap-2 shadow-xl backdrop-blur-md hover:border-red-500/30 transition-all text-card-foreground">
            <div className="w-12 h-12 rounded-xl bg-muted border border-border flex items-center justify-center text-foreground">
              <Volume2 className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-1 font-bold text-foreground text-sm tracking-wider">
              <span>WAV</span>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
          </div>

          {/* Loop Arrow Divider: TO */}
          <div className="flex flex-col items-center gap-1 z-20">
            <div className="w-10 h-10 rounded-full bg-card border border-red-500/40 flex items-center justify-center text-red-500 shadow-lg shadow-red-600/20">
              <RefreshCw className="w-4 h-4 animate-spin-slow" />
            </div>
            <span className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
              TO
            </span>
          </div>

          {/* Target Card: MP3 */}
          <div className="bg-card border-2 border-red-500/60 rounded-2xl p-5 w-32 sm:w-36 flex flex-col items-center gap-2 shadow-xl shadow-red-600/15 backdrop-blur-md scale-105 text-card-foreground">
            <div className="w-12 h-12 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-500">
              <Volume2 className="w-6 h-6 text-red-500" />
            </div>
            <div className="flex items-center gap-1 font-bold text-foreground text-sm tracking-wider">
              <span>MP3</span>
              <ChevronDown className="w-3.5 h-3.5 text-red-500" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
