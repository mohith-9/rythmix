import { Link } from "react-router-dom";
import { Music, Menu, X, LogOut, User } from "lucide-react"; // Added LogOut, User
import { Button } from "@/components/ui/button";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"; // Import Dropdown components

// Added props for auth state
interface NavbarProps {
    userId: string | null;
    onSignOut: () => void;
}

export const Navbar = ({ userId, onSignOut }: NavbarProps) => { // Use props
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const links = [
    { name: "Dashboard", href: "#dashboard" },
    { name: "API Docs", href: "#api" },
    { name: "Licensing", href: "#licensing" },
    { name: "About", href: "#about" },
  ];

  const handleMobileLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <nav className="fixed top-0 w-full z-50 glass border-b border-border/50 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <Music className="w-8 h-8 text-primary animate-pulse-glow" />
            <span className="text-2xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              Rhythmix
            </span>
          </Link>

          {/* Desktop Links & Auth */}
          <div className="hidden md:flex items-center gap-6">
            {links.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="text-foreground/80 hover:text-primary transition-colors text-sm font-medium"
              >
                {link.name}
              </a>
            ))}
             {/* Auth Dropdown */}
             {userId ? (
                 <DropdownMenu>
                     <DropdownMenuTrigger asChild>
                         <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                            <User className="h-5 w-5" />
                         </Button>
                     </DropdownMenuTrigger>
                     <DropdownMenuContent className="w-56" align="end" forceMount>
                         <DropdownMenuLabel className="font-normal">
                         <div className="flex flex-col space-y-1">
                             <p className="text-xs leading-none text-muted-foreground">
                             Signed in as
                             </p>
                             <p className="text-sm font-medium leading-none truncate">{userId}</p>
                         </div>
                         </DropdownMenuLabel>
                         <DropdownMenuSeparator />
                         <DropdownMenuItem onClick={onSignOut} className="cursor-pointer">
                             <LogOut className="mr-2 h-4 w-4" />
                             <span>Log out</span>
                         </DropdownMenuItem>
                     </DropdownMenuContent>
                 </DropdownMenu>
             ) : (
                 <span className="text-sm text-muted-foreground">Loading...</span> // Or a Sign In button if needed
             )}
          </div>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </Button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 space-y-2 animate-fade-in border-t border-border/50">
            {links.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="block px-4 py-2 text-foreground/80 hover:text-primary hover:bg-muted/50 rounded-md transition-colors"
                onClick={handleMobileLinkClick}
              >
                {link.name}
              </a>
            ))}
            {/* Mobile Auth Actions */}
             <div className="px-4 pt-4 pb-2">
                 {userId ? (
                     <>
                        <p className="text-xs text-muted-foreground mb-1">Signed in as:</p>
                        <p className="text-sm font-medium text-foreground truncate mb-3">{userId}</p>
                         <Button variant="outline" size="sm" onClick={() => { onSignOut(); handleMobileLinkClick(); }} className="w-full">
                             <LogOut className="mr-2 h-4 w-4" />
                             Sign Out
                         </Button>
                     </>
                 ) : (
                     <p className="text-sm text-muted-foreground">Authenticating...</p>
                 )}
             </div>
          </div>
        )}
      </div>
    </nav>
  );
};

