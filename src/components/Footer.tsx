import { Github, MessageCircle } from "lucide-react";
import { Music } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="w-full border-t border-border/50 bg-card/50 backdrop-blur-sm mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Branding */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Music className="w-6 h-6 text-primary" />
              {/* --- Renamed App --- */}
              <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Rhythmix
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Transform sound into art with AI-powered remix tools and real-time frequency visualization.
            </p>
          </div>

          {/* Attribution */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">Attribution</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                Audio search powered by{" "}
                <a
                  href="https://www.jamendo.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Jamendo API
                </a>
              </p>
              <p>
                Licensed under{" "}
                <a
                  href="https://creativecommons.org/licenses/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Creative Commons
                </a>
              </p>
            </div>
          </div>

          {/* Social Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">Connect</h4>
            <div className="flex gap-4">
              <a
                href="https://github.com" // Replace with actual link
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 flex items-center justify-center rounded-full bg-muted hover:bg-primary/20 transition-colors group"
                aria-label="GitHub"
              >
                <Github className="w-5 h-5 text-foreground group-hover:text-primary transition-colors" />
              </a>
              <a
                href="https://discord.com" // Replace with actual link
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 flex items-center justify-center rounded-full bg-muted hover:bg-secondary/20 transition-colors group"
                aria-label="Discord"
              >
                <MessageCircle className="w-5 h-5 text-foreground group-hover:text-secondary transition-colors" />
              </a>
              <a
                href="https://twitter.com" // Replace with actual link
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 flex items-center justify-center rounded-full bg-muted hover:bg-accent/20 transition-colors group"
                aria-label="Twitter"
              >
                <svg
                  className="w-5 h-5 text-foreground group-hover:text-accent transition-colors"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-border/50 text-center text-sm text-muted-foreground">
            {/* --- Renamed App --- */}
          <p>&copy; {new Date().getFullYear()} Rhythmix. Built with passion for music and code.</p>
        </div>
      </div>
    </footer>
  );
};
