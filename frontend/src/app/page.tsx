// =============================================================================
// OncSim — Landing Page
// =============================================================================
// Zone: Shell
// Muted Luxury + Medical aesthetic: warm cream, jewel tones, clinical precision
// =============================================================================

import Link from 'next/link';

function Navigation() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-cream/80 backdrop-blur-md border-b border-charcoal/5">
      <div className="mx-auto max-w-7xl px-8 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          {/* Medical cross logo */}
          <div className="w-8 h-8 relative">
            <div className="absolute inset-0 border border-navy/20 rotate-45" />
            <div className="absolute inset-1 flex items-center justify-center">
              <div className="w-4 h-[1.5px] bg-burgundy absolute" />
              <div className="w-[1.5px] h-4 bg-burgundy absolute" />
            </div>
          </div>
          <span className="font-display text-xl font-medium tracking-wide text-navy">
            OncSim
          </span>
        </Link>
        <div className="flex items-center gap-10">
          <Link
            href="#methodology"
            className="font-display text-sm uppercase tracking-[0.15em] text-charcoal-muted hover:text-navy transition-colors duration-300"
          >
            Methodology
          </Link>
          <Link
            href="#models"
            className="font-display text-sm uppercase tracking-[0.15em] text-charcoal-muted hover:text-navy transition-colors duration-300"
          >
            Models
          </Link>
          <Link
            href="/simulator"
            className="font-display text-sm uppercase tracking-[0.15em] text-gold hover:text-gold-dark transition-colors duration-300"
          >
            Enter Simulator
          </Link>
        </div>
      </div>
    </nav>
  );
}

// DNA Helix decorative component
function DNAHelix({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 120"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M20 0 C35 10, 35 20, 20 30 C5 40, 5 50, 20 60 C35 70, 35 80, 20 90 C5 100, 5 110, 20 120"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.3"
      />
      <path
        d="M20 0 C5 10, 5 20, 20 30 C35 40, 35 50, 20 60 C5 70, 5 80, 20 90 C35 100, 35 110, 20 120"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.3"
      />
      {/* Base pairs */}
      <line x1="8" y1="15" x2="32" y2="15" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <line x1="5" y1="30" x2="35" y2="30" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <line x1="8" y1="45" x2="32" y2="45" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <line x1="5" y1="60" x2="35" y2="60" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <line x1="8" y1="75" x2="32" y2="75" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <line x1="5" y1="90" x2="35" y2="90" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <line x1="8" y1="105" x2="32" y2="105" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
    </svg>
  );
}

// Cell division illustration
function CellDivision({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 60" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="30" cy="30" rx="20" ry="25" stroke="currentColor" strokeWidth="1" opacity="0.25" />
      <ellipse cx="70" cy="30" rx="20" ry="25" stroke="currentColor" strokeWidth="1" opacity="0.25" />
      <circle cx="30" cy="30" r="6" stroke="currentColor" strokeWidth="0.75" opacity="0.3" />
      <circle cx="70" cy="30" r="6" stroke="currentColor" strokeWidth="0.75" opacity="0.3" />
      {/* Connection/division line */}
      <path d="M48 20 Q50 30, 48 40" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <path d="M52 20 Q50 30, 52 40" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
    </svg>
  );
}

function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-8 pt-24 overflow-hidden">
      {/* Cell pattern background */}
      <div className="absolute inset-0 opacity-[0.04]">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="cells" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
              <circle cx="50" cy="50" r="30" fill="none" stroke="#1B365D" strokeWidth="0.5" />
              <circle cx="50" cy="50" r="8" fill="none" stroke="#722F37" strokeWidth="0.3" />
              <circle cx="0" cy="0" r="20" fill="none" stroke="#1B365D" strokeWidth="0.3" />
              <circle cx="100" cy="0" r="20" fill="none" stroke="#1B365D" strokeWidth="0.3" />
              <circle cx="0" cy="100" r="20" fill="none" stroke="#1B365D" strokeWidth="0.3" />
              <circle cx="100" cy="100" r="20" fill="none" stroke="#1B365D" strokeWidth="0.3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#cells)" />
        </svg>
      </div>

      {/* DNA helix decorations on sides */}
      <DNAHelix className="absolute left-16 top-1/4 h-48 text-navy opacity-40 hidden lg:block" />
      <DNAHelix className="absolute right-16 top-1/3 h-48 text-burgundy opacity-30 hidden lg:block" />

      {/* Top decorative element - medical cross */}
      <div className="absolute top-32 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 animate-init animate-fade-in">
        <div className="w-px h-12 bg-gradient-to-b from-transparent to-gold/40" />
        <div className="relative w-6 h-6">
          <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-gold/50 -translate-y-1/2" />
          <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-gold/50 -translate-x-1/2" />
        </div>
      </div>

      {/* Main content */}
      <div className="relative text-center max-w-4xl mx-auto">
        {/* Overline with medical context */}
        <p className="animate-init animate-fade-in stagger-1 font-display text-caption uppercase tracking-[0.35em] text-charcoal-muted mb-8">
          Computational Oncology Research Tool
        </p>

        {/* Main headline */}
        <h1 className="animate-init animate-fade-in stagger-2 font-display font-light text-display-lg md:text-display-xl text-navy mb-8">
          Precision Modeling for
          <br />
          <span className="text-gold-gradient">Tumor Dynamics</span>
        </h1>

        {/* Gold divider with medical cross */}
        <div className="animate-init animate-fade-in stagger-3 flex items-center justify-center gap-4 mb-8">
          <div className="w-16 h-px bg-gold" />
          <div className="relative w-3 h-3">
            <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-burgundy -translate-y-1/2" />
            <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-burgundy -translate-x-1/2" />
          </div>
          <div className="w-16 h-px bg-gold" />
        </div>

        {/* Subtext */}
        <p className="animate-init animate-fade-in stagger-4 text-body-lg text-charcoal-muted max-w-2xl mx-auto mb-12 leading-relaxed">
          Simulate tumor growth kinetics using clinically-validated differential equations.
          Explore chemotherapy, radiation, and immunotherapy treatment responses
          in an interactive research environment.
        </p>

        {/* CTA */}
        <div className="animate-init animate-fade-in stagger-5 flex flex-col sm:flex-row items-center justify-center gap-6">
          <Link
            href="/simulator"
            className="group relative overflow-hidden border-2 border-navy bg-navy px-10 py-4 font-display text-sm uppercase tracking-[0.2em] text-cream transition-all duration-500 hover:bg-transparent hover:text-navy"
          >
            <span className="relative z-10">Launch Simulator</span>
          </Link>
          <Link
            href="#methodology"
            className="font-display text-sm uppercase tracking-[0.2em] text-charcoal-muted hover:text-navy transition-colors duration-300 flex items-center gap-3"
          >
            <span>View Methodology</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </Link>
        </div>
      </div>

      {/* Cell division decoration bottom */}
      <CellDivision className="absolute bottom-20 left-1/2 -translate-x-1/2 w-32 text-navy" />

      {/* Bottom decorative corners with subtle plus signs */}
      <div className="absolute bottom-12 left-12 w-16 h-16 border-l border-b border-charcoal/10">
        <div className="absolute -top-1 -right-1 w-2 h-[1px] bg-gold/40" />
        <div className="absolute -top-1 -right-1 w-[1px] h-2 bg-gold/40" />
      </div>
      <div className="absolute bottom-12 right-12 w-16 h-16 border-r border-b border-charcoal/10">
        <div className="absolute -top-1 -left-1 w-2 h-[1px] bg-gold/40" />
        <div className="absolute -top-1 -left-1 w-[1px] h-2 bg-gold/40" />
      </div>
    </section>
  );
}

function MethodologySection() {
  return (
    <section id="methodology" className="py-32 px-8 bg-cream-warm relative overflow-hidden">
      {/* Subtle grid lines like medical paper */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(to right, #1B365D 1px, transparent 1px),
            linear-gradient(to bottom, #1B365D 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="max-w-6xl mx-auto relative">
        {/* Section header */}
        <div className="text-center mb-20">
          <p className="font-display text-caption uppercase tracking-[0.35em] text-gold mb-6">
            Clinical Framework
          </p>
          <h2 className="font-display font-light text-display-md text-navy mb-6">
            Evidence-Based Mathematical Models
          </h2>
          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-px bg-gold" />
            <div className="w-1.5 h-1.5 rounded-full bg-burgundy" />
            <div className="w-12 h-px bg-gold" />
          </div>
        </div>

        {/* Three pillars */}
        <div className="grid md:grid-cols-3 gap-12">
          {/* Pillar 1 - Growth */}
          <div className="text-center group">
            <div className="w-20 h-20 mx-auto mb-8 flex items-center justify-center border border-charcoal/15 group-hover:border-burgundy/50 transition-colors duration-500 relative">
              {/* Cell icon */}
              <svg className="w-10 h-10 text-navy" viewBox="0 0 40 40" fill="none">
                <circle cx="20" cy="20" r="14" stroke="currentColor" strokeWidth="1" />
                <circle cx="20" cy="20" r="5" stroke="currentColor" strokeWidth="0.75" className="text-burgundy" />
                <circle cx="14" cy="14" r="2" fill="currentColor" opacity="0.2" />
                <circle cx="26" cy="16" r="1.5" fill="currentColor" opacity="0.15" />
                <circle cx="24" cy="26" r="1.5" fill="currentColor" opacity="0.15" />
              </svg>
              <div className="absolute -top-1 -right-1 w-2 h-2">
                <div className="absolute top-1/2 left-0 right-0 h-[0.5px] bg-gold -translate-y-1/2" />
                <div className="absolute left-1/2 top-0 bottom-0 w-[0.5px] bg-gold -translate-x-1/2" />
              </div>
            </div>
            <h3 className="font-display text-display-sm text-navy mb-4">
              Tumor Kinetics
            </h3>
            <p className="text-body-md text-charcoal-muted leading-relaxed">
              Gompertz, Logistic, and Exponential growth models calibrated against
              clinical tumor doubling time data from peer-reviewed oncology literature.
            </p>
          </div>

          {/* Pillar 2 - Treatment */}
          <div className="text-center group">
            <div className="w-20 h-20 mx-auto mb-8 flex items-center justify-center border border-charcoal/15 group-hover:border-burgundy/50 transition-colors duration-500 relative">
              {/* Syringe/treatment icon */}
              <svg className="w-10 h-10 text-navy" viewBox="0 0 40 40" fill="none">
                <rect x="8" y="18" width="20" height="8" rx="1" stroke="currentColor" strokeWidth="1" />
                <line x1="28" y1="22" x2="34" y2="22" stroke="currentColor" strokeWidth="1" />
                <line x1="6" y1="22" x2="8" y2="22" stroke="currentColor" strokeWidth="1.5" />
                <line x1="12" y1="20" x2="12" y2="24" stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
                <line x1="16" y1="20" x2="16" y2="24" stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
                <line x1="20" y1="20" x2="20" y2="24" stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
                <line x1="24" y1="20" x2="24" y2="24" stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
              </svg>
              <div className="absolute -top-1 -right-1 w-2 h-2">
                <div className="absolute top-1/2 left-0 right-0 h-[0.5px] bg-gold -translate-y-1/2" />
                <div className="absolute left-1/2 top-0 bottom-0 w-[0.5px] bg-gold -translate-x-1/2" />
              </div>
            </div>
            <h3 className="font-display text-display-sm text-navy mb-4">
              Treatment Protocols
            </h3>
            <p className="text-body-md text-charcoal-muted leading-relaxed">
              Apply chemotherapy (log-kill hypothesis), radiation therapy (LQ model),
              and immunotherapy with configurable dosing schedules and response parameters.
            </p>
          </div>

          {/* Pillar 3 - Analysis */}
          <div className="text-center group">
            <div className="w-20 h-20 mx-auto mb-8 flex items-center justify-center border border-charcoal/15 group-hover:border-burgundy/50 transition-colors duration-500 relative">
              {/* Chart/monitoring icon */}
              <svg className="w-10 h-10 text-navy" viewBox="0 0 40 40" fill="none">
                <rect x="6" y="8" width="28" height="24" rx="2" stroke="currentColor" strokeWidth="1" />
                <polyline
                  points="10,24 16,20 20,26 26,14 30,18"
                  stroke="currentColor"
                  strokeWidth="1"
                  fill="none"
                  className="text-burgundy"
                />
                <line x1="6" y1="28" x2="34" y2="28" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
                <line x1="6" y1="20" x2="34" y2="20" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
                <line x1="6" y1="12" x2="34" y2="12" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
              </svg>
              <div className="absolute -top-1 -right-1 w-2 h-2">
                <div className="absolute top-1/2 left-0 right-0 h-[0.5px] bg-gold -translate-y-1/2" />
                <div className="absolute left-1/2 top-0 bottom-0 w-[0.5px] bg-gold -translate-x-1/2" />
              </div>
            </div>
            <h3 className="font-display text-display-sm text-navy mb-4">
              Real-Time Analysis
            </h3>
            <p className="text-body-md text-charcoal-muted leading-relaxed">
              Interactive 3D tumor visualization with synchronized time-series plots
              showing cell population, tumor volume, and treatment efficacy metrics.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function ModelsSection() {
  return (
    <section id="models" className="py-32 px-8 relative">
      {/* DNA pattern on side */}
      <DNAHelix className="absolute right-8 top-20 h-64 text-gold opacity-20 hidden xl:block" />

      <div className="max-w-6xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-20">
          <p className="font-display text-caption uppercase tracking-[0.35em] text-gold mb-6">
            Differential Equations
          </p>
          <h2 className="font-display font-light text-display-md text-navy mb-6">
            Clinically Validated Models
          </h2>
          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-px bg-gold" />
            <div className="w-1.5 h-1.5 rounded-full bg-burgundy" />
            <div className="w-12 h-px bg-gold" />
          </div>
        </div>

        {/* Model cards */}
        <div className="space-y-8">
          {/* Gompertz */}
          <div className="lux-card flex flex-col md:flex-row gap-8 items-start relative">
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-forest" />
              <span className="font-display text-caption uppercase tracking-[0.2em] text-forest">In Use</span>
            </div>
            <div className="md:w-1/3">
              <p className="font-display text-caption uppercase tracking-[0.25em] text-burgundy mb-3">
                Primary Growth Model
              </p>
              <h3 className="font-display text-display-sm text-navy mb-2">
                Gompertz Equation
              </h3>
              <p className="text-body-sm text-charcoal-muted">
                Standard model for human tumor growth with decelerating kinetics
              </p>
            </div>
            <div className="md:w-2/3 bg-cream-deep p-6 border-l-2 border-burgundy/40">
              <code className="font-mono text-sm text-navy block mb-4">
                dN/dt = -&alpha; &middot; N &middot; ln(N/K)
              </code>
              <p className="text-body-sm text-charcoal-muted italic">
                N = cell population | &alpha; = intrinsic growth rate | K = carrying capacity
              </p>
              <p className="text-body-sm text-charcoal-muted mt-3">
                Validated against breast, lung, and colon cancer clinical progression data.
              </p>
            </div>
          </div>

          {/* Logistic */}
          <div className="lux-card flex flex-col md:flex-row gap-8 items-start">
            <div className="md:w-1/3">
              <p className="font-display text-caption uppercase tracking-[0.25em] text-forest mb-3">
                Comparative Model
              </p>
              <h3 className="font-display text-display-sm text-navy mb-2">
                Logistic Growth
              </h3>
              <p className="text-body-sm text-charcoal-muted">
                Symmetric sigmoid for comparative tumor analysis
              </p>
            </div>
            <div className="md:w-2/3 bg-cream-deep p-6 border-l-2 border-forest/40">
              <code className="font-mono text-sm text-navy block mb-4">
                dN/dt = r &middot; N &middot; (1 - N/K)
              </code>
              <p className="text-body-sm text-charcoal-muted italic">
                r = per-capita growth rate | Inflection at K/2
              </p>
              <p className="text-body-sm text-charcoal-muted mt-3">
                Useful for early-stage tumor modeling and resource competition scenarios.
              </p>
            </div>
          </div>

          {/* Linear-Quadratic */}
          <div className="lux-card flex flex-col md:flex-row gap-8 items-start">
            <div className="md:w-1/3">
              <p className="font-display text-caption uppercase tracking-[0.25em] text-navy mb-3">
                Radiation Response
              </p>
              <h3 className="font-display text-display-sm text-navy mb-2">
                Linear-Quadratic Model
              </h3>
              <p className="text-body-sm text-charcoal-muted">
                Gold standard for radiation therapy cell survival
              </p>
            </div>
            <div className="md:w-2/3 bg-cream-deep p-6 border-l-2 border-navy/40">
              <code className="font-mono text-sm text-navy block mb-4">
                S = exp(-&alpha;D - &beta;D&sup2;)
              </code>
              <p className="text-body-sm text-charcoal-muted italic">
                S = survival fraction | D = dose (Gy) | &alpha;/&beta; ratio defines tissue sensitivity
              </p>
              <p className="text-body-sm text-charcoal-muted mt-3">
                Used in clinical radiotherapy planning for fractionation optimization.
              </p>
            </div>
          </div>

          {/* Log-kill */}
          <div className="lux-card flex flex-col md:flex-row gap-8 items-start">
            <div className="md:w-1/3">
              <p className="font-display text-caption uppercase tracking-[0.25em] text-burgundy mb-3">
                Chemotherapy Response
              </p>
              <h3 className="font-display text-display-sm text-navy mb-2">
                Log-Kill Hypothesis
              </h3>
              <p className="text-body-sm text-charcoal-muted">
                Fractional cell kill per treatment cycle
              </p>
            </div>
            <div className="md:w-2/3 bg-cream-deep p-6 border-l-2 border-burgundy/40">
              <code className="font-mono text-sm text-navy block mb-4">
                N<sub>post</sub> = N<sub>pre</sub> &middot; 10<sup>-k</sup>
              </code>
              <p className="text-body-sm text-charcoal-muted italic">
                k = log-kill factor | Each cycle kills constant fraction regardless of tumor size
              </p>
              <p className="text-body-sm text-charcoal-muted mt-3">
                Foundation of modern chemotherapy dosing and cycle scheduling.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProcessSection() {
  return (
    <section className="py-32 px-8 bg-navy text-cream relative overflow-hidden">
      {/* Subtle heartbeat/EKG line */}
      <div className="absolute top-1/2 left-0 right-0 h-px opacity-10">
        <svg width="100%" height="40" viewBox="0 0 1200 40" preserveAspectRatio="none">
          <path
            d="M0 20 L200 20 L220 20 L230 5 L240 35 L250 10 L260 25 L270 20 L400 20 L600 20 L620 20 L630 5 L640 35 L650 10 L660 25 L670 20 L800 20 L1000 20 L1020 20 L1030 5 L1040 35 L1050 10 L1060 25 L1070 20 L1200 20"
            stroke="#C4A962"
            strokeWidth="1"
            fill="none"
          />
        </svg>
      </div>

      <div className="max-w-5xl mx-auto relative">
        {/* Section header */}
        <div className="text-center mb-20">
          <p className="font-display text-caption uppercase tracking-[0.35em] text-gold mb-6">
            Simulation Protocol
          </p>
          <h2 className="font-display font-light text-display-md text-cream mb-6">
            Three-Phase Research Workflow
          </h2>
          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-px bg-gold" />
            <div className="w-1.5 h-1.5 rounded-full bg-gold" />
            <div className="w-12 h-px bg-gold" />
          </div>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-3 gap-16">
          <div className="relative">
            <span className="font-display text-8xl text-gold/20 absolute -top-8 -left-4">
              01
            </span>
            <div className="relative pt-12">
              <p className="font-display text-caption uppercase tracking-[0.2em] text-burgundy/80 mb-2">
                Configuration
              </p>
              <h3 className="font-display text-xl text-cream mb-4">
                Define Parameters
              </h3>
              <p className="text-body-md text-cream/70 leading-relaxed">
                Select cancer type from clinical presets (breast, lung, colon, prostate)
                or manually configure growth rate, carrying capacity, and initial tumor burden.
              </p>
            </div>
          </div>

          <div className="relative">
            <span className="font-display text-8xl text-gold/20 absolute -top-8 -left-4">
              02
            </span>
            <div className="relative pt-12">
              <p className="font-display text-caption uppercase tracking-[0.2em] text-forest/80 mb-2">
                Treatment Design
              </p>
              <h3 className="font-display text-xl text-cream mb-4">
                Configure Therapy
              </h3>
              <p className="text-body-md text-cream/70 leading-relaxed">
                Design multi-modal treatment protocols: chemotherapy cycles, radiation
                fractionation schedules, and immunotherapy timing with adjustable efficacy parameters.
              </p>
            </div>
          </div>

          <div className="relative">
            <span className="font-display text-8xl text-gold/20 absolute -top-8 -left-4">
              03
            </span>
            <div className="relative pt-12">
              <p className="font-display text-caption uppercase tracking-[0.2em] text-gold/80 mb-2">
                Analysis
              </p>
              <h3 className="font-display text-xl text-cream mb-4">
                Observe Outcomes
              </h3>
              <p className="text-body-md text-cream/70 leading-relaxed">
                Run real-time simulation with 3D tumor visualization and time-series analysis.
                Export data for further statistical analysis and presentation.
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center mt-20">
          <Link
            href="/simulator"
            className="inline-block border-2 border-gold bg-transparent px-12 py-5 font-display text-sm uppercase tracking-[0.2em] text-gold transition-all duration-500 hover:bg-gold hover:text-navy"
          >
            Begin Simulation
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="py-16 px-8 border-t border-charcoal/10 relative">
      {/* Subtle medical cross watermark */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.02] pointer-events-none">
        <div className="relative w-40 h-40">
          <div className="absolute top-1/2 left-0 right-0 h-8 bg-navy -translate-y-1/2" />
          <div className="absolute left-1/2 top-0 bottom-0 w-8 bg-navy -translate-x-1/2" />
        </div>
      </div>

      <div className="max-w-6xl mx-auto relative">
        {/* Disclaimer */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <svg className="w-4 h-4 text-burgundy" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <p className="font-display text-caption uppercase tracking-[0.25em] text-burgundy">
              Educational Use Only
            </p>
          </div>
          <p className="text-body-sm text-charcoal-muted max-w-2xl mx-auto">
            OncSim is a research and educational tool designed for academic exploration of
            mathematical oncology. It is not intended for clinical decision-making,
            diagnosis, or treatment planning.
          </p>
        </div>

        {/* Divider */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-charcoal/15 to-transparent mb-12" />

        {/* Bottom row */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 relative">
              <div className="absolute inset-0 border border-navy/30 rotate-45" />
              <div className="absolute inset-1 flex items-center justify-center">
                <div className="w-3 h-[1px] bg-burgundy/60 absolute" />
                <div className="w-[1px] h-3 bg-burgundy/60 absolute" />
              </div>
            </div>
            <p className="font-display text-sm text-charcoal-muted">
              OncSim
            </p>
          </div>
          <p className="text-body-sm text-charcoal-muted">
            Computational precision for oncology education
          </p>
          <Link
            href="/simulator"
            className="font-display text-sm uppercase tracking-[0.15em] text-gold hover:text-gold-dark transition-colors duration-300"
          >
            Launch Simulator
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-cream">
      <Navigation />
      <HeroSection />
      <MethodologySection />
      <ModelsSection />
      <ProcessSection />
      <Footer />
    </main>
  );
}
