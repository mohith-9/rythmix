import { Button } from "./ui/button";
import { ReactNode } from "react";

interface HeroBlockProps {
  emoji: string;
  title: string;
  description: string;
  ctaText: string;
  onCtaClick: () => void;
  gradient: string;
  children?: ReactNode;
}

export const HeroBlock = ({
  emoji,
  title,
  description,
  ctaText,
  onCtaClick,
  gradient,
  children,
}: HeroBlockProps) => {
  return (
    <div
      className={`relative group overflow-hidden rounded-2xl glass p-8 md:p-12 hover-lift waveform-bg ${gradient}`}
    >
      {/* Animated ripple effect on hover */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-primary/20 rounded-full animate-ripple" />
      </div>

      <div className="relative z-10 space-y-6">
        {/* Title with emoji */}
        <div className="space-y-2">
          <div className="text-6xl animate-float">{emoji}</div>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground neon-text">
            {title}
          </h2>
        </div>

        {/* Description */}
        <p className="text-lg text-foreground/80 max-w-md">{description}</p>

        {/* CTA Button */}
        <Button
          size="lg"
          onClick={onCtaClick}
          className="group/btn relative overflow-hidden bg-gradient-to-r from-primary to-secondary hover:scale-105 transition-transform animate-glow-pulse"
        >
          <span className="relative z-10">{ctaText}</span>
          <div className="absolute inset-0 bg-gradient-to-r from-secondary to-primary opacity-0 group-hover/btn:opacity-100 transition-opacity" />
        </Button>

        {/* Optional children (for waveform SVGs, etc.) */}
        {children}
      </div>

      {/* Background decoration */}
      <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
    </div>
  );
};
