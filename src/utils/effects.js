// Visual Effects Configuration
// Used by RankBadge and other components to apply additive visual effects.

export const BADGE_EFFECTS = {
  glow: {
    label: "Glow",
    description: "Adds a colored glow around the badge",
    className: "shadow-[0_0_15px_rgba(var(--effect-color),0.5)]", // Dynamic color via style var? or we calculate it
    // For simplicity, we might handle shadow in the component style prop,
    // but here we define the 'id' and metadata.
  },
  pulse: {
    label: "Pulse",
    description: "Slowly pulses opacity",
    animation: {
      opacity: [1, 0.6, 1],
      transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
    },
  },
  shine: {
    label: "Shine",
    description: "A passing light reflection effect",
    // This usually requires a child element overlay
    hasOverlay: true,
    overlayClass:
      "absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent",
    overlayAnimation: {
      x: ["100%", "-100%"],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        repeatDelay: 3,
        ease: "linear",
      },
    },
  },
  glitch: {
    label: "Glitch",
    description: "Occasional digital distortion",
    animation: {
      x: [0, -2, 2, -1, 0],
      y: [0, 1, -1, 0],
      transition: { duration: 0.2, repeat: Infinity, repeatDelay: 4 },
    },
  },
  border: {
    label: "Neon Border",
    description: "Double border effect",
    className: "ring-2 ring-offset-1 ring-offset-transparent",
    // dynamic ring color handled in component
  },
  sparkles: {
    label: "Sparkles",
    description: "Floating particles",
    hasOverlay: true, // Will require a specific Sparkles component or logic
  },
};

export const BADGE_STYLES = {
  solid: { label: "Solid", className: "bg-opacity-100" },
  outline: { label: "Outline", className: "bg-transparent border-2" },
  glass: {
    label: "Glass",
    className: "bg-opacity-20 backdrop-blur-md border border-white/10",
  },
  gradient: { label: "Gradient", className: "bg-gradient-to-r" },
};
