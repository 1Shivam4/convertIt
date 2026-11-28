import Hero from "@/components/Hero";
import FileDropzone from "../../components/FileDropzone";
import SupportConversions from "@/components/SupportConversions";
import FeaturesGrid from "@/components/FeaturesGrid";

export default function PublicPage() {
  return (
    <div className="relative w-full bg-background text-foreground overflow-hidden">
      {/* Background Decorative Grids and Radial Glows */}
      <div className="absolute inset-0 bg-grid-pattern opacity-50 pointer-events-none" />
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-red-600/10 via-red-500/5 to-transparent blur-3xl rounded-full pointer-events-none" />

      {/* ── SECTION 1: HERO & DROPZONE STAGE ── */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-12 sm:pb-16 space-y-10 sm:space-y-14">
        <Hero />
        <FileDropzone />
      </section>

      {/* ── SECTION 2: SUPPORTED CONVERSIONS ── */}
      <section className="relative z-10 border-t border-border/60 py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <SupportConversions />
        </div>
      </section>

      {/* ── SECTION 3: FEATURES & TRUST PILLARS ── */}
      <section className="relative z-10 border-t border-border/60 py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <FeaturesGrid />
        </div>
      </section>
    </div>
  );
}
