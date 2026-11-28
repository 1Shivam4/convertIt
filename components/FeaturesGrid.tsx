import { ShieldCheck, Sliders, Zap } from "lucide-react";

export default function FeaturesGrid() {
  return (
    <div className="space-y-10 sm:space-y-12">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold uppercase tracking-wider">
          <span>Engineered for Production</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          Why Choose ConvertIt
        </h2>
        <p className="text-muted-foreground text-sm sm:text-base max-w-xl mx-auto">
          High-performance conversion infrastructure built with speed and security at the core.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        <div className="bg-card border border-border hover:border-red-500/30 rounded-2xl p-6 sm:p-7 space-y-3.5 shadow-sm transition-all text-card-foreground">
          <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
            <Zap className="w-6 h-6" />
          </div>
          <h4 className="text-xl font-bold text-foreground">Lightning Fast</h4>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Go backend with asynchronous queue workers ensures heavy conversions process in seconds.
          </p>
        </div>

        <div className="bg-card border border-border hover:border-red-500/30 rounded-2xl p-6 sm:p-7 space-y-3.5 shadow-sm transition-all text-card-foreground">
          <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h4 className="text-xl font-bold text-foreground">Zero-Knowledge Privacy</h4>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Your files are encrypted in-transit and automatically purged from server disks immediately after completion.
          </p>
        </div>

        <div className="bg-card border border-border hover:border-red-500/30 rounded-2xl p-6 sm:p-7 space-y-3.5 shadow-sm transition-all text-card-foreground">
          <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
            <Sliders className="w-6 h-6" />
          </div>
          <h4 className="text-xl font-bold text-foreground">Full Fidelity Tuning</h4>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Adjust resolutions, quality settings, video bitrate, audio codecs, and document dimensions with precision.
          </p>
        </div>
      </div>
    </div>
  );
}
