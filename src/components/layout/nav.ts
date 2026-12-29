import { Briefcase, Compass, Hammer, LayoutDashboard, Map, Sparkles, UserRound, type LucideIcon } from "lucide-react";

/** Navigation shared by the header (client) and footer (server). Kept out of "use client" files so both can read it. */

export const marketingNav = [
  { href: "/#problem", label: "The problem" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#what-you-get", label: "Why SkillBridge" },
];

/** The seven places in the app. Every item leads to a working page. */
export const appNav: Array<{ href: string; label: string; short: string; icon: LucideIcon; match: string[] }> = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard, match: ["/dashboard", "/report", "/start"] },
  { href: "/skills", label: "Discover Skills", short: "Skills", icon: Sparkles, match: ["/skills", "/experience", "/preferences", "/insights"] },
  { href: "/careers", label: "Career Paths", short: "Careers", icon: Compass, match: ["/careers"] },
  { href: "/roadmap", label: "My Roadmap", short: "Roadmap", icon: Map, match: ["/roadmap", "/learn"] },
  { href: "/proof-of-work", label: "Proof of Work", short: "Proof", icon: Hammer, match: ["/proof-of-work"] },
  { href: "/opportunities", label: "Opportunities", short: "Jobs", icon: Briefcase, match: ["/opportunities"] },
  { href: "/profile", label: "My Profile", short: "Profile", icon: UserRound, match: ["/profile"] },
];

