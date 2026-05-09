/// <reference types="vite/client" />
import { memo, useState, useEffect, useRef, useMemo, createContext, useContext } from "react";
import { motion, AnimatePresence, useScroll, useSpring, useMotionValue, useTransform } from "framer-motion";
import { ArrowUpRight, ArrowRight, X, Plus, Minus, Sun, Moon, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { sendInquiryEmail, type InquiryFormData } from "./utils/inquiry";

// ─────────────────────────────────────────────────────────────
//  DARK MODE CONTEXT
// ─────────────────────────────────────────────────────────────
const ThemeCtx = createContext<{ dark: boolean; toggle: () => void }>({ dark: false, toggle: () => {} });
function useTheme() { return useContext(ThemeCtx); }

// ─────────────────────────────────────────────────────────────
//  DATA
// ─────────────────────────────────────────────────────────────
type Project = {
  id: string;
  title: string;
  client: string;
  year: string;
  category: string;
  description: string;
  longDescription: string;
  tags: string[];
  accent: string;
  pattern: "dots" | "grid" | "circles" | "waves" | "lines";
};

const PROJECTS: Project[] = [
  {
    id: "portfolio",
    title: "Portfolio",
    client: "Chaos Studios",
    year: "2026",
    category: "Mac OS Archive",
    description: "A desktop-style archive for designs, videos, and collaboration notes.",
    longDescription:
      "Open folders, preview PNGs, play videos with sound, and read collaboration text files inside an interactive vintage iMac interface.",
    tags: ["PNG", "MP4", "Text", "Archive"],
    accent: "#e0f27e",
    pattern: "circles",
  },
];

const SECTIONS = [
  { id: "intro", label: "Intro" },
  { id: "work", label: "Work" },
  { id: "services", label: "Services" },
  { id: "process", label: "Process" },
  { id: "studio", label: "Studio" },
  { id: "contact", label: "Contact" },
];

const RING_TEXT = "CREATE • DISRUPT • CONNECT • CHAOS MEDIA • CREATE • DISRUPT • CONNECT • CHAOS MEDIA • ";

const SERVICES = [
  { num: "01", title: "Brand Identity", desc: "Logo systems, typography, voice, and visual languages built to last." },
  { num: "02", title: "Web Design & Engineering", desc: "From marketing sites to design systems, shipped end-to-end." },
  { num: "03", title: "Product Design", desc: "Apps and SaaS interfaces grounded in research and craft." },
  { num: "04", title: "Film & Motion", desc: "Cinematic storytelling, brand films, and motion graphics." },
  { num: "05", title: "Campaign", desc: "Integrated campaigns spanning film, photography, and OOH." },
  { num: "06", title: "Creative Direction", desc: "Strategic creative leadership for complex, ambitious work." },
];

const PROCESS_STEPS = [
  { num: "01", title: "Discover", text: "We start by listening. Workshops, audits, and immersion to understand your business and the people you serve." },
  { num: "02", title: "Define", text: "We translate insights into direction — clear strategy, measurable goals, and a creative brief that focuses the work." },
  { num: "03", title: "Design", text: "We design in the open. Iterative concepts, presented in living prototypes, refined together as the system takes shape." },
  { num: "04", title: "Deliver", text: "We ship and stay. Production, launch, and ongoing support to make sure the work performs in the real world." },
];

const STUDIO_STATS = [
  { n: "10+", l: "Projects shipped" },
  { n: "2 yrs", l: "Of practice" },
  { n: "100%", l: "Creativity" },
  { n: "92%", l: "Client retention" },
];

const STUDIO_CLIENTS = [
  "International Youth Congress",
  "Love at First Print",
  "City Montessori School",
  "First5",
];

const BUDGET_OPTIONS = ["< 10k", "10-25k", "25-50k", "50k+"];

// ─── Portfolio file system ─────────────────────────────────────
// Add files to these folders and rebuild:
// - src/portfolio/pngs: PNG/JPG/WebP/GIF files appear in Designs
// - src/portfolio/videos: MP4/WebM/OGG/MOV files appear in Videos
// - src/portfolio/text: TXT/MD files appear in Collaboration
type MacFile = {
  id: string;
  name: string;
  title: string;
  kind: "image" | "video" | "text";
  src?: string;
  content?: string;
  meta: string;
};

// Backward-compatible alias for the older slideshow internals below.
type Design = MacFile;

type MacFolder = {
  id: "designs" | "videos" | "collaboration";
  name: string;
  path: string;
  files: MacFile[];
};

const portfolioImageModules = import.meta.glob("./portfolio/pngs/*.{png,jpg,jpeg,webp,gif}", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;

const portfolioVideoModules = import.meta.glob("./portfolio/videos/*.{mp4,webm,ogg,mov}", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;

const portfolioTextModules = import.meta.glob("./portfolio/text/*.{txt,md}", {
  eager: true,
  import: "default",
  query: "?raw",
}) as Record<string, string>;

function titleFromPath(path: string) {
  const file = path.split("/").pop() || path;
  return file
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const uploadedImages: MacFile[] = Object.entries(portfolioImageModules).map(([path, src]) => ({
  id: path,
  name: titleFromPath(path),
  title: titleFromPath(path),
  kind: "image",
  src,
  meta: "PNG · Uploaded",
}));

const uploadedVideos: MacFile[] = Object.entries(portfolioVideoModules).map(([path, src]) => ({
  id: path,
  name: titleFromPath(path),
  title: titleFromPath(path),
  kind: "video",
  src,
  meta: "MP4 · Uploaded",
}));

const uploadedTexts: MacFile[] = Object.entries(portfolioTextModules).map(([path, content]) => ({
  id: path,
  name: titleFromPath(path),
  title: titleFromPath(path),
  kind: "text",
  content,
  meta: "TXT · Editable",
}));

const fallbackImages: MacFile[] = Array.from({ length: 26 }, (_, i) => i + 1).map((n) => ({
  id: `fallback-design-${n}`,
  name: `Design ${String(n).padStart(2, "0")}`,
  title: `Design ${String(n).padStart(2, "0")}`,
  kind: "image",
  src: `/design-${String(n).padStart(2, "0")}.png`,
  meta: "PNG · Public",
}));

const PORTFOLIO_FOLDERS: MacFolder[] = [
  {
    id: "designs",
    name: "Designs",
        path: "/Chaos Studios/Designs",
    files: uploadedImages.length > 0 ? uploadedImages : fallbackImages,
  },
  {
    id: "videos",
    name: "Videos",
        path: "/Chaos Studios/Videos",
    files: uploadedVideos,
  },
  {
    id: "collaboration",
    name: "Blogs",
        path: "/Chaos Studios/Blogs",
    files: uploadedTexts,
  },
];

// Legacy slideshow aliases kept for the archived iMac component below.
const DESIGNS: Design[] = PORTFOLIO_FOLDERS[0].files;

function stringToGradient(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
  return `hsl(${Math.abs(h) % 360}, 50%, 50%)`;
}

function stringToGradient2(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 7) - h);
  return `hsl(${(Math.abs(h) + 120) % 360}, 45%, 55%)`;
}

// ─────────────────────────────────────────────────────────────
//  CUSTOM CURSOR
// ─────────────────────────────────────────────────────────────
function CustomCursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { damping: 30, stiffness: 500, mass: 0.4 });
  const sy = useSpring(y, { damping: 30, stiffness: 500, mass: 0.4 });
  const [hovering, setHovering] = useState(false);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        x.set(e.clientX);
        y.set(e.clientY);
        const target = e.target as HTMLElement;
        const interactive = target.closest("a, button, [data-cursor='hover']");
        setHovering(!!interactive);
      });
    };
    window.addEventListener("mousemove", move, { passive: true });
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      window.removeEventListener("mousemove", move);
    };
  }, [x, y]);

  return (
    <motion.div
      className="custom-cursor fixed top-0 left-0 pointer-events-none z-[9998] lg:block"
      style={{ x: sx, y: sy }}
    >
      <motion.div
        animate={{
          width: hovering ? 44 : 8,
          height: hovering ? 44 : 8,
          x: hovering ? -22 : -4,
          y: hovering ? -22 : -4,
          opacity: hovering ? 0.15 : 1,
        }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="rounded-full"
        style={{ backgroundColor: "var(--dm-cursor)" }}
      />
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────
//  AMBIENT INTERACTIONS
// ─────────────────────────────────────────────────────────────
function AmbientDot({ x, y, strength, size = 4 }: { x: number; y: number; strength: number; size?: number }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { damping: 28, stiffness: 90, mass: 0.8 });
  const sy = useSpring(my, { damping: 28, stiffness: 90, mass: 0.8 });
  const raf = useRef<number | null>(null);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        mx.set(nx * strength);
        my.set(ny * strength);
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      window.removeEventListener("mousemove", onMove);
    };
  }, [mx, my, strength]);

  return (
    <motion.span
      className="absolute rounded-full"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        x: sx,
        y: sy,
        backgroundColor: "var(--dm-primary)",
        opacity: 0.16,
      }}
    />
  );
}

function AmbientInteractions() {
  const cursorX = useMotionValue(-400);
  const cursorY = useMotionValue(-400);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const glowX = useSpring(cursorX, { damping: 38, stiffness: 120, mass: 0.6 });
  const glowY = useSpring(cursorY, { damping: 38, stiffness: 120, mass: 0.6 });
  const layerX = useSpring(useTransform(mx, [-0.5, 0.5], [-18, 18]), { damping: 34, stiffness: 80 });
  const layerY = useSpring(useTransform(my, [-0.5, 0.5], [-12, 12]), { damping: 34, stiffness: 80 });
  const gridRotate = useSpring(useTransform(mx, [-0.5, 0.5], [-1.2, 1.2]), { damping: 40, stiffness: 70 });

  const raf = useRef<number | null>(null);
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        cursorX.set(e.clientX);
        cursorY.set(e.clientY);
        mx.set(e.clientX / window.innerWidth - 0.5);
        my.set(e.clientY / window.innerHeight - 0.5);
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      window.removeEventListener("mousemove", onMove);
    };
  }, [cursorX, cursorY, mx, my]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {/* Cursor-following wash: soft enough to read as ambience, not a spotlight. */}
      <motion.div
        className="absolute w-[360px] h-[360px] md:w-[520px] md:h-[520px] rounded-full"
        style={{
          x: glowX,
          y: glowY,
          translateX: "-50%",
          translateY: "-50%",
          background:
            "radial-gradient(circle, rgba(224,242,126,0.18) 0%, rgba(0,132,255,0.08) 36%, transparent 68%)",
          filter: "blur(18px)",
          opacity: 0.75,
        }}
      />

      {/* Slow parallax grid that reacts to the cursor. */}
      <motion.div
        className="absolute -inset-24 opacity-[0.055]"
        style={{
          x: layerX,
          y: layerY,
          rotate: gridRotate,
          backgroundImage:
            "linear-gradient(var(--dm-primary) 1px, transparent 1px), linear-gradient(90deg, var(--dm-primary) 1px, transparent 1px)",
          backgroundSize: "86px 86px",
          maskImage: "radial-gradient(circle at center, black 0%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(circle at center, black 0%, transparent 72%)",
        }}
      />

      {/* Tiny magnetic points inspired by the site's side-line language. */}
      <div className="absolute inset-0 hidden md:block">
        <AmbientDot x={16} y={24} strength={22} />
        <AmbientDot x={82} y={18} strength={-18} size={3} />
        <AmbientDot x={72} y={38} strength={14} />
        <AmbientDot x={24} y={58} strength={-16} size={3} />
        <AmbientDot x={88} y={68} strength={18} />
        <AmbientDot x={42} y={82} strength={12} size={3} />
      </div>

      <motion.div
        className="absolute left-[8%] top-[72%] h-px w-32"
        style={{ x: layerX, backgroundColor: "var(--dm-primary)", opacity: 0.12 }}
      />
      <motion.div
        className="absolute right-[10%] top-[28%] h-px w-24"
        style={{ x: layerY, backgroundColor: "var(--dm-primary)", opacity: 0.1 }}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  THEME TOGGLE
// ─────────────────────────────────────────────────────────────
function ThemeToggle() {
  const { dark, toggle } = useTheme();
  return (
    <motion.button
      onClick={toggle}
      data-cursor="hover"
      aria-label="Toggle dark mode"
      className="relative w-9 h-9 rounded-full flex items-center justify-center dm-invert-bg dm-invert-text hover:scale-110 transition-transform"
      whileTap={{ scale: 0.9, rotate: 180 }}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {dark ? (
          <motion.div key="sun" initial={{ opacity: 0, rotate: -90 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 90 }} transition={{ duration: 0.2 }}>
            <Sun size={15} strokeWidth={2.5} />
          </motion.div>
        ) : (
          <motion.div key="moon" initial={{ opacity: 0, rotate: 90 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: -90 }} transition={{ duration: 0.2 }}>
            <Moon size={15} strokeWidth={2.5} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

// ─────────────────────────────────────────────────────────────
//  HEADER
// ─────────────────────────────────────────────────────────────
function Header({ activeSection, onNavigate }: { activeSection: string; onNavigate: (id: string) => void }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const update = () => {
      const d = new Date();
      const opts: Intl.DateTimeFormatOptions = {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      };
      setTime(d.toLocaleTimeString("en-IN", opts) + " IST");
    };
    update();
    const t = setInterval(update, 30000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-30 glass-light border-b border-soft">
      <nav className="flex items-stretch justify-between px-4 py-3 font-mono text-[11px] uppercase tracking-wider">
        {/* Left: brand */}
        <div className="flex flex-col gap-1 items-start">
          <button
            onClick={() => onNavigate("intro")}
            className="flex items-center gap-2 text-primary-color hover:opacity-70 transition-opacity"
            data-cursor="hover"
          >
            <span className="inline-block w-2 h-2 rounded-full dm-invert-bg" />
            <span className="font-semibold tracking-[0.08em]">ChaosStudios®</span>
            <span className="text-tertiary">/Creatives</span>
          </button>
          <span className="text-tertiary nav-location hidden md:block">
            India · Est. 2026
          </span>
        </div>

        {/* Center: nav links */}
        <div className="hidden md:flex items-center gap-5 self-center">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => onNavigate(s.id)}
              data-cursor="hover"
              className={`relative transition-colors duration-150 ${
                activeSection === s.id ? "text-primary-color" : "text-tertiary hover:text-primary-color"
              }`}
            >
              <span className="inline-flex items-center gap-1">
                {activeSection === s.id && (
                  <motion.span
                    layoutId="nav-indicator"
                    className="inline-block w-1.5 h-1.5 rounded-full dm-invert-bg"
                  />
                )}
                {s.label}
              </span>
            </button>
          ))}
        </div>

        {/* Right: theme toggle + contact */}
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <div className="flex flex-col gap-1 items-end nav-contact">
            <a
              href="https://mail.google.com/mail/?view=cm&to=chaosstudios2026@gmail.com"
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className="text-primary-color hover:text-tertiary transition-colors flex items-center gap-1"
            >
              <span className="hidden sm:inline">chaosstudios2026@gmail.com</span>
              <ArrowUpRight size={11} strokeWidth={2.5} />
            </a>
            <span className="text-tertiary hidden md:flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7cc05c] animate-pulse-soft" />
              Available · {time}
            </span>
          </div>
        </div>
      </nav>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────
//  FOOTER
// ─────────────────────────────────────────────────────────────
function Footer({ onScrollUp }: { onScrollUp: () => void }) {
  const { scrollYProgress } = useScroll();
  const [progress, setProgress] = useState(0);
  useEffect(() => scrollYProgress.on("change", (v) => setProgress(v)), [scrollYProgress]);

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-30 pointer-events-none">
      <div className="glass-light border-t border-soft pointer-events-auto">
        <div className="flex items-center justify-between px-4 py-3 font-mono text-[11px] uppercase tracking-wider">
          {/* Left */}
          <div className="hidden md:flex items-center gap-3 text-tertiary">
            <span>©2026</span>
            <span className="text-primary-color">Create. Disrupt. Connect.</span>
          </div>

          {/* Center: progress */}
          <div className="flex items-center gap-3 flex-1 md:flex-none md:w-40 mx-2 md:mx-4">
            <span className="text-tertiary tabular-nums text-[10px]">{Math.round(progress * 100).toString().padStart(2, "0")}</span>
            <div className="flex-1 h-[1px] relative overflow-hidden" style={{ backgroundColor: "var(--dm-border)" }}>
              <motion.div
                className="absolute top-0 left-0 h-full dm-invert-bg"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <span className="text-tertiary tabular-nums text-[10px]">100</span>
          </div>

          {/* Right: socials */}
          <div className="flex items-center gap-3">
            <a href="https://www.instagram.com/thechaosstudios_/" target="_blank" rel="noopener noreferrer" data-cursor="hover" className="text-tertiary hover:text-primary-color transition-colors">IG</a>
            <a href="https://x.com/StudiosCha74917" target="_blank" rel="noopener noreferrer" data-cursor="hover" className="text-tertiary hover:text-primary-color transition-colors">TW</a>
            <button
              onClick={onScrollUp}
              data-cursor="hover"
              className="ml-2 flex items-center gap-1 text-primary-color hover:text-tertiary transition-colors"
            >
              Top
              <ArrowUpRight size={11} strokeWidth={2.5} className="rotate-[-45deg]" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─────────────────────────────────────────────────────────────
//  SIDE MENU
// ─────────────────────────────────────────────────────────────
function SideMenu({ activeSection, onNavigate }: { activeSection: string; onNavigate: (id: string) => void }) {
  return (
    <div className="fixed right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2.5 pointer-events-auto hidden md:flex items-end">
      {SECTIONS.map((s) => (
        <div
          key={s.id}
          className="group flex items-center justify-end h-3.5 cursor-pointer gap-2"
          onClick={() => onNavigate(s.id)}
          data-cursor="hover"
        >
          <span className="font-mono text-[9px] uppercase tracking-wider text-tertiary opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
            {s.label}
          </span>
          <div
            className={`h-px transition-all duration-300 ease-out ${
              activeSection === s.id
                ? "w-8"
                : "w-4 group-hover:w-6"
            }`}
            style={{ backgroundColor: activeSection === s.id ? "var(--dm-primary)" : "var(--dm-tertiary)" }}
          />
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  HERO INTRO
// ─────────────────────────────────────────────────────────────
function Intro() {
  const ringChars = useMemo(() => RING_TEXT.split(""), []);

  return (
    <section id="intro" className="relative min-h-screen flex items-center justify-center px-6 pt-24 pb-32">
      {/* Background subtle wash */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] rounded-full opacity-50 blur-[100px]"
          style={{ background: "radial-gradient(circle, #e0f27e33, transparent 70%)" }} />
        <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] rounded-full opacity-40 blur-[100px]"
          style={{ background: "radial-gradient(circle, #0084ff22, transparent 70%)" }} />
      </div>

      <div className="relative w-full max-w-6xl mx-auto grid lg:grid-cols-[1fr_auto_1fr] gap-12 items-center justify-items-center">
        {/* Left: meta info card */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="hidden lg:flex flex-col gap-2 font-mono text-[12px] text-secondary self-end pb-6"
        >
          <div className="text-tertiary">[ 01 / Studio ]</div>
          <div className="text-primary-color text-[16px] font-medium">Chaos Studios</div>
          <div className="leading-relaxed max-w-[280px]">
            An independent creative studio building brand systems, websites, and films for the boldest companies in tech and culture.
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7cc05c] animate-pulse-soft" />
            <span className="text-tertiary">Booking Q1 2026</span>
          </div>
        </motion.div>

        {/* Center: rotating ring + center mark */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.23, 1, 0.32, 1] }}
          className="relative w-[280px] h-[280px] md:w-[360px] md:h-[360px] mx-auto"
        >
          {/* Rotating text ring */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="text-ring text-[14px]"
              style={{ ["--total" as string]: ringChars.length } as React.CSSProperties}
            >
              {ringChars.map((c, i) => (
                <span key={i} style={{ ["--index" as string]: i } as React.CSSProperties}>
                  {c}
                </span>
              ))}
            </div>
          </div>

          {/* Center Logo (uses blend modes to hide white image background in both themes) */}
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            <img
              src="/logo.png"
              alt="Chaos Studios Logo"
              className="w-32 h-32 md:w-44 md:h-44 object-contain logo-adaptive"
              draggable={false}
            />
          </div>

          {/* Floating sparkles */}
          <motion.div
            className="absolute top-0 right-4 text-primary-color"
            animate={{ y: [0, -8, 0], rotate: [0, 180, 360] }}
            transition={{ duration: 6, repeat: Infinity }}
          >
            ✦
          </motion.div>
          <motion.div
            className="absolute bottom-4 left-0 text-primary-color"
            animate={{ y: [0, 8, 0], rotate: [0, -180, -360] }}
            transition={{ duration: 8, repeat: Infinity }}
          >
            ✦
          </motion.div>
        </motion.div>

        {/* Right: short tagline / status */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="hidden lg:flex flex-col gap-2 font-mono text-[12px] text-secondary self-end pb-6 text-right"
        >
          <div className="text-tertiary">[ 02 / Now ]</div>
          <div className="text-primary-color text-[16px] font-medium">Currently</div>
          <div className="leading-relaxed max-w-[280px] ml-auto">
            Crafting brand systems and digital products for music, tech, and culture.
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5">
            <span className="text-tertiary">Scroll to explore</span>
            <span>↓</span>
          </div>
        </motion.div>
      </div>

      {/* Bottom big text */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.6, ease: [0.23, 1, 0.32, 1] }}
        className="absolute bottom-24 left-0 right-0 text-center px-6 pointer-events-none"
      >
        <p className="font-serif italic text-2xl md:text-4xl text-primary-color leading-tight max-w-3xl mx-auto">
          A creative studio for brands that don't whisper.
        </p>
      </motion.div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
//  PATTERN COMPONENT
// ─────────────────────────────────────────────────────────────
function PatternBg({ pattern, color }: { pattern: Project["pattern"]; color: string }) {
  if (pattern === "dots") {
    return (
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
        <pattern id={`dots-${color}`} x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="11" cy="11" r="1.4" fill={color} opacity="0.7" />
        </pattern>
        <rect width="100%" height="100%" fill={`url(#dots-${color})`} />
      </svg>
    );
  }
  if (pattern === "grid") {
    return (
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
        <pattern id={`grid-${color}`} x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d={`M 40 0 L 0 0 0 40`} fill="none" stroke={color} strokeWidth="0.6" opacity="0.5" />
        </pattern>
        <rect width="100%" height="100%" fill={`url(#grid-${color})`} />
      </svg>
    );
  }
  if (pattern === "circles") {
    return (
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 400 300">
        {[...Array(8)].map((_, i) => (
          <circle key={i} cx="200" cy="150" r={20 + i * 18} fill="none" stroke={color} strokeWidth="0.8" opacity={0.6 - i * 0.06} />
        ))}
      </svg>
    );
  }
  if (pattern === "waves") {
    return (
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 400 300">
        {[...Array(12)].map((_, i) => (
          <path key={i} d={`M 0 ${30 + i * 22} Q 100 ${10 + i * 22} 200 ${30 + i * 22} T 400 ${30 + i * 22}`} fill="none" stroke={color} strokeWidth="0.8" opacity="0.5" />
        ))}
      </svg>
    );
  }
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 400 300">
      {[...Array(20)].map((_, i) => (
        <line key={i} x1={i * 21} y1="0" x2={i * 21 - 100} y2="300" stroke={color} strokeWidth="0.8" opacity="0.4" />
      ))}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────
//  WORK SECTION
// ─────────────────────────────────────────────────────────────
function Work({ onOpen }: { onOpen: (p: Project) => void }) {
  return (
    <section id="work" className="relative px-4 md:px-6 py-32">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-end justify-between mb-12">
          <div>
            <div className="label mb-3">[ 02 / Selected Work ]</div>
            <h2 className="font-serif text-5xl md:text-7xl text-primary-color leading-[0.95]">
              Recent <span className="italic">work.</span>
            </h2>
          </div>
          <div className="hidden md:block label-dark">01 Archive</div>
        </div>

        <div className="grid max-w-3xl gap-4 md:gap-6">
          {PROJECTS.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} onOpen={() => onOpen(p)} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ProjectCard({ project, index, onOpen }: { project: Project; index: number; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [hover, setHover] = useState(false);

  return (
    <motion.button
      ref={ref}
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15%" }}
      transition={{ duration: 0.7, delay: (index % 3) * 0.1, ease: [0.23, 1, 0.32, 1] }}
      onClick={onOpen}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      data-cursor="hover"
      className="group relative text-left overflow-hidden rounded-lg dm-bg-soft border border-soft cursor-pointer"
    >
      <div className="relative aspect-[8/5] overflow-hidden bg-white" style={{ backgroundColor: project.accent + "15" }}>
        <PatternBg pattern={project.pattern} color={project.accent} />
        <motion.div
          animate={{ scale: hover ? 1.05 : 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 25 }}
          className="absolute inset-0 flex items-center justify-center p-6"
        >
          <img
            src="/design-thumb.png"
            alt="Chaos Studios portfolio thumbnail"
            className="w-full h-full object-contain"
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: hover ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 backdrop-blur-[2px] flex items-center justify-center"
          style={{ backgroundColor: "var(--dm-wash)" }}
        >
          <div className="px-5 py-2 dm-invert-bg dm-invert-text font-mono text-[11px] uppercase tracking-wider rounded-full flex items-center gap-2">
            View Project <ArrowUpRight size={12} strokeWidth={2.5} />
          </div>
        </motion.div>

        <div className="absolute top-4 left-4 font-mono text-[11px] uppercase tracking-wider text-tertiary">
          [{(index + 1).toString().padStart(2, "0")}]
        </div>
      </div>

      <div className="flex items-center justify-between px-5 py-4 border-t border-soft">
        <div>
          <div className="font-tight text-[17px] font-medium text-primary-color">{project.title}</div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-tertiary mt-0.5">{project.category}</div>
        </div>
        <div className="font-mono text-[11px] text-tertiary">{project.year}</div>
      </div>
    </motion.button>
  );
}

// ─── Portfolio iMac: desktop folders for PNGs, videos, and text ──
function FinderWindow({ onOpen }: { onOpen: (idx: number) => void }) {
  return (
    <div className="absolute inset-0 flex flex-col bg-[#ece9d8]">
      <div className="h-6 bg-gradient-to-b from-[#fff] to-[#d8d8d8] border-b border-[#999] flex items-center px-2 gap-2">
        <div className="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e]" />
        <div className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123]" />
        <div className="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29]" />
        <span className="ml-2 font-mono text-[10px] text-[#333] font-bold">Designs</span>
      </div>
      <div className="h-8 bg-[#e2e2e2] border-b border-[#aaa] flex items-center px-2 gap-2">
        <div className="flex gap-1">
          <div className="w-6 h-5 bg-[#dcdcdc] rounded border border-[#bbb] flex items-center justify-center text-[8px]">◀</div>
          <div className="w-6 h-5 bg-[#dcdcdc] rounded border border-[#bbb] flex items-center justify-center text-[8px]">▶</div>
        </div>
        <div className="flex-1 h-5 bg-white border border-[#aaa] rounded text-[10px] px-2 flex items-center text-[#555]">/Chaos Studios/Designs</div>
        <div className="text-[10px] text-[#666]">{DESIGNS.length} items</div>
      </div>
      <div className="flex-1 p-3 grid grid-cols-3 md:grid-cols-4 gap-3 content-start overflow-y-auto">
        {DESIGNS.map((d, i) => (
          <button key={d.title} onClick={() => onOpen(i)} className="group flex flex-col items-center gap-1 p-1 rounded hover:bg-[#3875d9] hover:text-white transition-colors">
            <div className="w-14 h-14 md:w-16 md:h-16 bg-white border border-[#ccc] rounded shadow-sm overflow-hidden flex items-center justify-center">
              <img src={d.src} alt={d.title} className="w-full h-full object-cover" loading="lazy" decoding="async" />
            </div>
            <span className="text-[9px] md:text-[10px] font-mono text-center leading-tight line-clamp-2 group-hover:text-white">{d.title}</span>
          </button>
        ))}
      </div>
      <div className="h-5 bg-[#e2e2e2] border-t border-[#aaa] flex items-center px-2 text-[9px] text-[#666]">Available space: 128 MB</div>
    </div>
  );
}

// ─── iMAC SHOWCASE with Window Manager ─────────────────────────
function MacShowcase({ designs }: { designs: Design[] }) {
  type Win = { id: string; type: 'finder' | 'viewer'; idx?: number };
  const [stack, setStack] = useState<Win[]>([{ id: 'home', type: 'finder' }]);
  const [minimized, setMinimized] = useState<Win[]>([]);
  const [maximized, setMaximized] = useState(false);
  const activeWin = stack.length > 0 ? stack[stack.length - 1] : null;

  const [viewerIdx, setViewerIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [imgError, setImgError] = useState(false);
  const [direction, setDirection] = useState(1);

  useEffect(() => { setImgError(false); }, [viewerIdx]);

  const SLIDE_MS = 5000;
  useEffect(() => {
    if (!playing || activeWin?.type !== 'viewer') return;
    const startedAt = Date.now();
    const tick = setInterval(() => {
      const p = Math.min((Date.now() - startedAt) / SLIDE_MS, 1);
      setProgress(p);
      if (p >= 1) { setDirection(1); setViewerIdx(i => (i + 1) % designs.length); }
    }, 50);
    return () => clearInterval(tick);
  }, [playing, activeWin?.type, viewerIdx, designs.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeWin?.type !== 'viewer') return;
      if (e.key === 'ArrowLeft') { setDirection(-1); setViewerIdx(i => (i - 1 + designs.length) % designs.length); }
      else if (e.key === 'ArrowRight') { setDirection(1); setViewerIdx(i => (i + 1) % designs.length); }
      else if (e.key === ' ') { e.preventDefault(); setPlaying(p => !p); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeWin?.type, designs.length]);

  const openViewer = (idx: number) => {
    setViewerIdx(idx); setPlaying(true); setProgress(0);
    setStack(prev => [...prev, { id: `v-${idx}-${Date.now()}`, type: 'viewer', idx }]);
  };
  const closeActive = () => {
    setStack(prev => {
      if (prev.length <= 1) return prev;
      return prev.slice(0, -1);
    });
  };
  const minimizeActive = () => {
    setStack(prev => {
      if (prev.length <= 1) return prev;
      const win = prev[prev.length - 1];
      setMinimized(m => [...m, win]);
      return prev.slice(0, -1);
    });
  };
  const restoreMinimized = (win: Win) => {
    setStack(prev => [...prev, win]);
    setMinimized(prev => prev.filter(w => w.id !== win.id));
  };

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const sRotateX = useSpring(rotateX, { damping: 22, stiffness: 180, mass: 0.6 });
  const sRotateY = useSpring(rotateY, { damping: 22, stiffness: 180, mass: 0.6 });
  const stageRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    rotateY.set(((e.clientX - rect.left) / rect.width - 0.5) * 14);
    rotateX.set(-((e.clientY - rect.top) / rect.height - 0.5) * 10);
  };

  const cur = designs[viewerIdx];

  return (
    <div className="w-full">
      <div ref={stageRef} className="imac-stage relative mx-auto max-w-[640px] py-8 select-none" onMouseMove={handleMouseMove} onMouseLeave={() => { rotateX.set(0); rotateY.set(0); }}>
        <motion.div style={{ rotateX: sRotateX, rotateY: sRotateY, transformStyle: "preserve-3d" }} className="relative">
          <div className="imac-body relative mx-auto" style={{ width: "100%", maxWidth: 560, aspectRatio: "1 / 0.92", borderRadius: "44px / 50px", padding: "44px 52px 84px 52px" }}>
            <div className="absolute pointer-events-none" style={{ inset: "8px", borderRadius: "36px / 42px", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.35)" }} />
            <div className="imac-bezel relative w-full h-full p-[18px]">
              <div className="imac-screen w-full h-full">
                {/* Menubar */}
                <div className="menubar-grad relative z-20 flex items-center justify-between px-2 py-[3px] font-mono text-[9px] md:text-[10px] tracking-tight">
                  <div className="flex items-center gap-3">
                    <span className="font-bold">▭</span><span>File</span><span>Edit</span><span>View</span>
                    <span className="hidden md:inline">Window</span><span className="hidden md:inline">Help</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="hidden md:inline">{stack.length} window{stack.length > 1 ? 's' : ''}</span>
                    <span>◷ {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}</span>
                  </div>
                </div>

                {/* Desktop Area */}
                <div className="relative w-full bg-[#e9e6dc] overflow-hidden" style={{ height: "calc(100% - 22px)" }}>
                  <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgba(0,0,0,0.18) 1px, transparent 0)", backgroundSize: "6px 6px" }} />

                  <AnimatePresence>
                    {activeWin && (
                      <motion.div
                        key={activeWin.id}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                        className="absolute inset-0 flex flex-col"
                        style={{ marginLeft: maximized ? "-18px" : "0", marginRight: maximized ? "-18px" : "0", marginTop: maximized ? "-18px" : "0", marginBottom: maximized ? "-18px" : "0" }}
                      >
                        {/* Titlebar */}
                        <div className="relative z-10 flex items-center justify-between px-2 py-1 font-mono text-[9px] md:text-[10px] text-[#1a1a1a]" style={{ background: "linear-gradient(180deg, #d8d8d8 0%, #b8b8b8 100%)", borderBottom: "1px solid #888" }}>
                          <div className="flex items-center gap-[6px]">
                            <button onClick={e => { e.stopPropagation(); closeActive(); }} className="w-[11px] h-[11px] rounded-full group flex items-center justify-center" style={{ background: "linear-gradient(180deg, #ff6058 0%, #e2463f 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(0,0,0,0.15)", border: "1px solid rgba(0,0,0,0.2)" }}>
                              <span className="text-[7px] leading-none opacity-0 group-hover:opacity-100 font-bold text-[#7a1a14]" style={{ marginTop: -1 }}>×</span>
                            </button>
                            <button onClick={e => { e.stopPropagation(); minimizeActive(); }} className="w-[11px] h-[11px] rounded-full group flex items-center justify-center" style={{ background: "linear-gradient(180deg, #ffbd2e 0%, #de9f20 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(0,0,0,0.15)", border: "1px solid rgba(0,0,0,0.2)" }}>
                              <span className="text-[7px] leading-none opacity-0 group-hover:opacity-100 font-bold text-[#995700]" style={{ marginTop: -1 }}>−</span>
                            </button>
                            <button onClick={e => { e.stopPropagation(); setMaximized(m => !m); }} className="w-[11px] h-[11px] rounded-full group flex items-center justify-center" style={{ background: "linear-gradient(180deg, #28c840 0%, #1aab2f 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(0,0,0,0.15)", border: "1px solid rgba(0,0,0,0.2)" }}>
                              <span className="text-[7px] leading-none opacity-0 group-hover:opacity-100 font-bold text-[#006500]" style={{ marginTop: -1 }}>+</span>
                            </button>
                            <span className="ml-2 truncate">{activeWin.type === 'finder' ? 'Designs' : `${cur?.title}.psd`}</span>
                          </div>
                          <span className="text-[#444] hidden md:inline">{activeWin.type === 'viewer' ? cur?.meta : ''}</span>
                        </div>

                        {/* Window Content */}
                        <div className="flex-1 relative overflow-hidden">
                          {activeWin.type === 'finder' ? (
                            <FinderWindow onOpen={openViewer} />
                          ) : (
                            <div className="absolute inset-0 bg-[#e9e6dc]">
                              <AnimatePresence mode="wait" custom={direction}>
                                <motion.div key={viewerIdx} custom={direction} initial={{ opacity: 0, x: direction * 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -direction * 60 }} transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }} className="absolute inset-0 flex items-center justify-center">
                                  {imgError ? (
                                    <div className="w-full h-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${stringToGradient(cur?.title || '')}22, ${stringToGradient2(cur?.title || '')}33)` }}>
                                      <div className="text-center px-4"><div className="font-serif italic text-xl md:text-2xl text-primary-color opacity-60 mb-1">{cur?.title}</div><div className="font-mono text-[10px] uppercase tracking-wider text-tertiary">{cur?.meta}</div></div>
                                    </div>
                                  ) : (
                                    <img src={cur?.src} alt={cur?.title} className="w-full h-full object-contain" draggable={false} loading="lazy" decoding="async" onError={() => setImgError(true)} />
                                  )}
                                </motion.div>
                              </AnimatePresence>
                              <div className="absolute top-0 left-0 right-0 h-[2px] bg-black/10 z-20"><motion.div className="h-full bg-black/60" style={{ width: `${progress * 100}%` }} /></div>
                              <AnimatePresence>{!playing && <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="absolute top-2 right-2 z-30 px-1.5 py-0.5 bg-black/70 text-white font-mono text-[8px] uppercase tracking-wider rounded-sm">⏸ Paused</motion.div>}</AnimatePresence>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 bottom-[40px] w-3 h-3 md:w-4 md:h-4 rounded-full bg-white/40" />
            <div className="imac-led absolute right-[60px] bottom-[42px] w-2.5 h-2.5 rounded-full" />
            <div className="absolute left-1/2 -translate-x-1/2 bottom-[18px] w-[140px] h-[3px] rounded-full bg-black/30" style={{ boxShadow: "inset 0 1px 1px rgba(0,0,0,0.6)" }} />
          </div>
          <div className="relative mx-auto" style={{ marginTop: "-18px", width: "62%", transform: "translateZ(-30px)" }}>
            <div className="imac-stand mx-auto" style={{ height: 22, borderRadius: "0 0 60% 60% / 0 0 100% 100%" }} />
            <div className="mx-auto" style={{ width: "76%", height: 8, marginTop: -2, borderRadius: "50%", background: "radial-gradient(ellipse at 50% 0%, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 70%)", filter: "blur(2px)" }} />
          </div>
        </motion.div>
      </div>

      {/* Dock for minimized windows */}
      {minimized.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex justify-center gap-2">
          {minimized.map(win => (
            <button key={win.id} onClick={() => restoreMinimized(win)} data-cursor="hover" className="group flex flex-col items-center gap-1">
              <div className="w-10 h-10 rounded-lg bg-[#e9e6dc] border border-[#aaa] shadow-lg flex items-center justify-center overflow-hidden hover:scale-110 transition-transform">
                {win.type === 'finder' ? <span className="text-[10px]">📁</span> : <img src={designs[win.idx || 0]?.src} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />}
              </div>
              <span className="font-mono text-[7px] text-tertiary group-hover:text-primary-color">{win.type === 'finder' ? 'Designs' : designs[win.idx || 0]?.title.slice(0, 8)}</span>
            </button>
          ))}
        </motion.div>
      )}

      {/* Controls (only for viewer) */}
      {activeWin?.type === 'viewer' && (
        <div className="mt-6 flex flex-col items-center gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => { setDirection(-1); setViewerIdx(i => (i - 1 + designs.length) % designs.length); }} data-cursor="hover" className="w-11 h-11 rounded-full border border-soft text-primary-color hover:dm-invert-bg hover:dm-invert-text flex items-center justify-center transition-colors"><ChevronLeft size={18} /></button>
            <button onClick={() => setPlaying(p => !p)} data-cursor="hover" className="w-12 h-12 rounded-full dm-invert-bg dm-invert-text flex items-center justify-center hover:scale-105 transition-transform">{playing ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}</button>
            <button onClick={() => { setDirection(1); setViewerIdx(i => (i + 1) % designs.length); }} data-cursor="hover" className="w-11 h-11 rounded-full border border-soft text-primary-color hover:dm-invert-bg hover:dm-invert-text flex items-center justify-center transition-colors"><ChevronRight size={18} /></button>
          </div>
          <div className="flex items-center gap-2">
            {designs.map((_, i) => (
              <button key={i} onClick={() => { setDirection(i > viewerIdx ? 1 : -1); setViewerIdx(i); }} data-cursor="hover" className={`h-1.5 rounded-full transition-all duration-300 ${i === viewerIdx ? "w-8 dm-invert-bg" : "w-1.5"}`} style={i !== viewerIdx ? { backgroundColor: "var(--dm-tertiary)" } : {}} />
            ))}
          </div>
          <div className="text-center font-mono text-[11px] uppercase tracking-wider text-tertiary mt-1"><span className="text-primary-color">{cur?.title}</span><span className="mx-2">·</span><span>{cur?.meta}</span></div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-tertiary opacity-70">← / → to navigate · space to pause</div>
        </div>
      )}
    </div>
  );
}

// ─── Portfolio iMac: desktop folders for PNGs, videos, and text ──
type PortfolioWindow =
  | { id: string; type: "desktop" }
  | { id: string; type: "folder"; folder: MacFolder }
  | { id: string; type: "file"; folder: MacFolder; file: MacFile };

function PortfolioMacShowcase() {
  const [stack, setStack] = useState<PortfolioWindow[]>([{ id: "desktop", type: "desktop" }]);
  const [minimized, setMinimized] = useState<PortfolioWindow[]>([]);
  const [maximized, setMaximized] = useState(false);
  const activeWin = stack[stack.length - 1] || { id: "desktop", type: "desktop" as const };

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const sRotateX = useSpring(rotateX, { damping: 22, stiffness: 180, mass: 0.6 });
  const sRotateY = useSpring(rotateY, { damping: 22, stiffness: 180, mass: 0.6 });
  const stageRef = useRef<HTMLDivElement>(null);

  const openFolder = (folder: MacFolder) => {
    setMaximized(false);
    setStack((prev) => [...prev, { id: `folder-${folder.id}-${Date.now()}`, type: "folder", folder }]);
  };

  const openFile = (folder: MacFolder, file: MacFile) => {
    setMaximized(false);
    setStack((prev) => [...prev, { id: `file-${file.id}-${Date.now()}`, type: "file", folder, file }]);
  };

  const closeActive = () => {
    setMaximized(false);
    setStack((prev) => (prev.length <= 1 ? [{ id: "desktop", type: "desktop" }] : prev.slice(0, -1)));
  };

  const minimizeActive = () => {
    if (activeWin.type === "desktop") return;
    setMaximized(false);
    setMinimized((prev) => [...prev, activeWin]);
    setStack((prev) => (prev.length <= 1 ? [{ id: "desktop", type: "desktop" }] : prev.slice(0, -1)));
  };

  const restoreWindow = (win: PortfolioWindow) => {
    setMinimized((prev) => prev.filter((w) => w.id !== win.id));
    setStack((prev) => [...prev, win]);
  };

  const windowTitle = (win: PortfolioWindow) => {
    if (win.type === "desktop") return "Portfolio";
    if (win.type === "folder") return win.folder.name;
    return win.file.name;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    rotateY.set(((e.clientX - rect.left) / rect.width - 0.5) * 14);
    rotateX.set(-((e.clientY - rect.top) / rect.height - 0.5) * 10);
  };

  const iconForFile = (file: MacFile) => {
    if (file.kind === "image") return <img src={file.src} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />;
    if (file.kind === "video") return <span className="text-white text-2xl">▶</span>;
    return <span className="font-mono text-[12px] text-[#232324]">TXT</span>;
  };

  const renderDesktop = () => (
    <div className="absolute inset-0 bg-[#e9e6dc] p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 content-start overflow-auto">
      {PORTFOLIO_FOLDERS.map((folder) => (
        <button key={folder.id} onClick={() => openFolder(folder)} className="group flex flex-col items-center gap-1 p-1 rounded w-full active:bg-[#3875d9] hover:bg-[#3875d9] active:text-white hover:text-white transition-colors touch-manipulation">
          <div className="relative w-14 h-10 sm:w-16 sm:h-12 rounded-md bg-[#f6d46b] border border-[#bd9c35] shadow-md before:absolute before:left-2 before:-top-2 before:w-6 sm:before:w-7 before:h-3 before:rounded-t-md before:bg-[#f1cc5c] before:border before:border-[#bd9c35]" />
          <span className="font-mono text-[9px] sm:text-[10px] text-center text-[#1a1a1a] group-hover:text-white">{folder.name}</span>
          <span className="font-mono text-[7px] sm:text-[8px] text-[#666] group-hover:text-white/80">{folder.files.length} items</span>
        </button>
      ))}
    </div>
  );

  const renderFolder = (folder: MacFolder) => (
    <div className="absolute inset-0 flex flex-col bg-[#ece9d8]">
      <div className="h-8 bg-[#e2e2e2] border-b border-[#aaa] flex items-center px-2 gap-2">
        <div className="flex gap-1"><div className="w-6 h-5 bg-[#dcdcdc] rounded border border-[#bbb] flex items-center justify-center text-[8px]">◀</div><div className="w-6 h-5 bg-[#dcdcdc] rounded border border-[#bbb] flex items-center justify-center text-[8px]">▶</div></div>
        <div className="flex-1 h-5 bg-white border border-[#aaa] rounded text-[10px] px-2 flex items-center text-[#555]">{folder.path}</div>
        <div className="text-[10px] text-[#666]">{folder.files.length} items</div>
      </div>
      {folder.files.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div>
            <div className="font-serif italic text-2xl text-[#232324] mb-2">This folder is empty.</div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#666] max-w-xs">
              Add files to {folder.id === "videos" ? "src/portfolio/videos" : folder.id === "designs" ? "src/portfolio/pngs" : "src/portfolio/text"} and rebuild.
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 content-start overflow-y-auto">
          {folder.files.map((file) => (
            <button key={file.id} onClick={() => openFile(folder, file)} className="group flex flex-col items-center gap-1 p-1 rounded active:bg-[#3875d9] hover:bg-[#3875d9] active:text-white hover:text-white transition-colors touch-manipulation">
              <div className={`w-14 h-14 sm:w-16 sm:h-16 border border-[#ccc] rounded shadow-sm overflow-hidden flex items-center justify-center ${file.kind === "video" ? "bg-[#111]" : "bg-white"}`}>{iconForFile(file)}</div>
              <span className="text-[9px] sm:text-[10px] font-mono text-center leading-tight line-clamp-2 text-[#1a1a1a] group-hover:text-white">{file.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderFile = (file: MacFile) => (
    <div className="absolute inset-0 bg-[#e9e6dc] flex items-center justify-center">
      {file.kind === "image" && <img src={file.src} alt={file.name} className="w-full h-full object-contain" loading="lazy" decoding="async" />}
      {file.kind === "video" && <video src={file.src} className="w-full h-full bg-black" controls playsInline preload="none" />}
      {file.kind === "text" && (
        <div className="w-full h-full bg-white text-[#1a1a1a] overflow-auto p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">
          {file.content || "Empty text file."}
        </div>
      )}
    </div>
  );

  const renderActiveContent = () => {
    if (activeWin.type === "desktop") return renderDesktop();
    if (activeWin.type === "folder") return renderFolder(activeWin.folder);
    return renderFile(activeWin.file);
  };

  return (
    <div className="w-full">
      <div ref={stageRef} className="imac-stage relative mx-auto max-w-[640px] py-8 select-none" onMouseMove={handleMouseMove} onMouseLeave={() => { rotateX.set(0); rotateY.set(0); }}>
        <motion.div style={{ rotateX: sRotateX, rotateY: sRotateY, transformStyle: "preserve-3d" }} className="relative">
          <div className="imac-body relative mx-auto" style={{ width: "100%", maxWidth: 560, aspectRatio: "1 / 0.92", borderRadius: "44px / 50px", padding: "44px 52px 84px 52px" }}>
            <div className="absolute pointer-events-none" style={{ inset: "8px", borderRadius: "36px / 42px", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.35)" }} />
            <div className="imac-bezel relative w-full h-full p-[18px]">
              <div className="imac-screen w-full h-full">
                <div className="menubar-grad relative z-20 flex items-center justify-between px-2 py-[3px] font-mono text-[9px] md:text-[10px] tracking-tight">
                  <div className="flex items-center gap-3"><span className="font-bold">▭</span><span>File</span><span>Edit</span><span>View</span><span className="hidden md:inline">Window</span><span className="hidden md:inline">Help</span></div>
                  <div className="flex items-center gap-2"><span className="hidden md:inline">{stack.length} window{stack.length > 1 ? "s" : ""}</span><span>◷ {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}</span></div>
                </div>
                <div className="relative w-full bg-[#e9e6dc] overflow-hidden" style={{ height: "calc(100% - 22px)" }}>
                  <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgba(0,0,0,0.18) 1px, transparent 0)", backgroundSize: "6px 6px" }} />
                  <AnimatePresence mode="wait">
                    <motion.div key={activeWin.id} initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16, scale: 0.96 }} transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }} className="absolute inset-0 flex flex-col" style={{ margin: maximized ? -18 : 0 }}>
                      <div className="relative z-10 flex items-center justify-between px-2 py-1 font-mono text-[9px] md:text-[10px] text-[#1a1a1a]" style={{ background: "linear-gradient(180deg, #d8d8d8 0%, #b8b8b8 100%)", borderBottom: "1px solid #888" }}>
                        <div className="flex items-center gap-[6px]">
                          <button onClick={(e) => { e.stopPropagation(); closeActive(); }} className="w-[11px] h-[11px] rounded-full group flex items-center justify-center" style={{ background: "linear-gradient(180deg, #ff6058 0%, #e2463f 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(0,0,0,0.15)", border: "1px solid rgba(0,0,0,0.2)" }}><span className="text-[7px] leading-none opacity-0 group-hover:opacity-100 font-bold text-[#7a1a14]" style={{ marginTop: -1 }}>×</span></button>
                          <button onClick={(e) => { e.stopPropagation(); minimizeActive(); }} className="w-[11px] h-[11px] rounded-full group flex items-center justify-center" style={{ background: "linear-gradient(180deg, #ffbd2e 0%, #de9f20 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(0,0,0,0.15)", border: "1px solid rgba(0,0,0,0.2)" }}><span className="text-[7px] leading-none opacity-0 group-hover:opacity-100 font-bold text-[#995700]" style={{ marginTop: -1 }}>−</span></button>
                          <button onClick={(e) => { e.stopPropagation(); setMaximized((m) => !m); }} className="w-[11px] h-[11px] rounded-full group flex items-center justify-center" style={{ background: "linear-gradient(180deg, #28c840 0%, #1aab2f 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(0,0,0,0.15)", border: "1px solid rgba(0,0,0,0.2)" }}><span className="text-[7px] leading-none opacity-0 group-hover:opacity-100 font-bold text-[#006500]" style={{ marginTop: -1 }}>+</span></button>
                          <span className="ml-2 truncate">{windowTitle(activeWin)}</span>
                        </div>
                      </div>
                      <div className="flex-1 relative overflow-hidden">{renderActiveContent()}</div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 bottom-[40px] w-3 h-3 md:w-4 md:h-4 rounded-full bg-white/40" />
            <div className="imac-led absolute right-[60px] bottom-[42px] w-2.5 h-2.5 rounded-full" />
            <div className="absolute left-1/2 -translate-x-1/2 bottom-[18px] w-[140px] h-[3px] rounded-full bg-black/30" style={{ boxShadow: "inset 0 1px 1px rgba(0,0,0,0.6)" }} />
          </div>
          <div className="relative mx-auto" style={{ marginTop: "-18px", width: "62%", transform: "translateZ(-30px)" }}>
            <div className="imac-stand mx-auto" style={{ height: 22, borderRadius: "0 0 60% 60% / 0 0 100% 100%" }} />
            <div className="mx-auto" style={{ width: "76%", height: 8, marginTop: -2, borderRadius: "50%", background: "radial-gradient(ellipse at 50% 0%, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 70%)", filter: "blur(2px)" }} />
          </div>
        </motion.div>
      </div>
      {minimized.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex justify-center gap-2">
          {minimized.map((win) => (
            <button key={win.id} onClick={() => restoreWindow(win)} data-cursor="hover" className="group flex flex-col items-center gap-1">
              <div className="w-10 h-10 rounded-lg bg-[#e9e6dc] border border-[#aaa] shadow-lg flex items-center justify-center overflow-hidden hover:scale-110 transition-transform">
                <span className="text-[10px]">{win.type === "folder" ? "📁" : win.type === "file" && win.file.kind === "video" ? "▶" : win.type === "file" && win.file.kind === "text" ? "TXT" : "▧"}</span>
              </div>
              <span className="font-mono text-[7px] text-tertiary group-hover:text-primary-color">{windowTitle(win).slice(0, 10)}</span>
            </button>
          ))}
        </motion.div>
      )}
      <div className="mt-5 text-center font-mono text-[10px] uppercase tracking-wider text-tertiary opacity-75">Open folders, launch files, close windows, minimize to dock, and play MP4s with controls.</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
//  PROJECT OVERLAY
// ─────────────────────────────────────────────────────────────
function ProjectOverlay({ project, onClose }: { project: Project | null; onClose: () => void }) {
  useEffect(() => {
    if (project) {
      document.documentElement.classList.add("overflow-hidden");
      document.body.style.overflow = "hidden";
    } else {
      document.documentElement.classList.remove("overflow-hidden");
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [project]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[1000] dm-bg overflow-y-auto"
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: "-100%" }}
            transition={{ duration: 0.9, ease: [0.85, 0, 0.15, 1] }}
            className="fixed inset-0 z-[1001] pointer-events-none"
            style={{ backgroundColor: project.accent }}
          />

          <button
            onClick={onClose}
            data-cursor="hover"
            className="fixed top-4 right-4 z-[1002] w-10 h-10 rounded-full dm-invert-bg dm-invert-text flex items-center justify-center hover:scale-110 transition-transform"
            aria-label="Close project"
          >
            <X size={18} />
          </button>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="max-w-4xl mx-auto px-6 py-20"
          >
            <div className="flex items-start justify-between mb-10 pb-6 border-b border-soft">
              <div>
                <div className="label mb-2">{project.category} · {project.year}</div>
                <h1 className="font-serif text-5xl md:text-7xl text-primary-color leading-tight">{project.title}</h1>
              </div>
              <a
                href="https://www.instagram.com/thechaosstudios_?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==" target="_blank" rel="noopener noreferrer" data-cursor="hover"
                className="hidden md:flex items-center gap-1.5 font-mono text-[11px] uppercase border border-soft text-primary-color px-3 py-2 hover:dm-invert-bg hover:dm-invert-text transition-colors"
              >
                Open Archive <ArrowUpRight size={12} strokeWidth={2.5} />
              </a>
            </div>

            <PortfolioMacShowcase />

            <div className="text-center mt-20 pb-10">
              <button onClick={onClose} data-cursor="hover" className="font-mono text-[11px] uppercase tracking-wider text-tertiary hover:text-primary-color flex items-center gap-2 mx-auto">
                <X size={12} /> Close Project
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─────────────────────────────────────────────────────────────
//  SERVICES
// ─────────────────────────────────────────────────────────────
function Services() {
  const [open, setOpen] = useState<string | null>("01");

  return (
    <section id="services" className="relative px-4 md:px-6 py-32 dm-bg-soft">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12">
          <div className="label mb-3">[ 03 / Capabilities ]</div>
          <h2 className="font-serif text-5xl md:text-7xl text-primary-color leading-[0.95]">
            Services <span className="italic">we offer.</span>
          </h2>
        </div>

        <div className="border-t border-soft">
          {SERVICES.map((s) => (
            <motion.div key={s.num} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="border-b border-soft">
              <button
                data-cursor="hover"
                onMouseEnter={() => setOpen(s.num)}
                onFocus={() => setOpen(s.num)}
                onClick={() => setOpen(open === s.num ? null : s.num)}
                className="w-full flex items-center justify-between py-6 group text-left"
              >
                <div className="flex items-center gap-6 md:gap-10">
                  <span className="font-mono text-[11px] text-tertiary tabular-nums">{s.num}</span>
                  <span className="font-serif italic text-2xl md:text-4xl text-primary-color group-hover:translate-x-2 transition-transform duration-500">{s.title}</span>
                </div>
                <span className="text-primary-color">{open === s.num ? <Minus size={18} /> : <Plus size={18} />}</span>
              </button>
              <AnimatePresence>
                {open === s.num && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
                    <div className="pl-0 md:pl-[88px] pr-4 pb-8 max-w-2xl">
                      <p className="text-secondary text-[15px] leading-relaxed">{s.desc}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
//  PROCESS
// ─────────────────────────────────────────────────────────────
function Process() {
  return (
    <section id="process" className="relative px-4 md:px-6 py-32">
      <div className="max-w-6xl mx-auto">
        <div className="mb-16 max-w-3xl">
          <div className="label mb-3">[ 04 / How We Work ]</div>
          <h2 className="font-serif text-5xl md:text-7xl text-primary-color leading-[0.95] mb-6">
            From chaos to <span className="italic">clarity.</span>
          </h2>
          <p className="text-secondary text-[15px] leading-relaxed max-w-xl">
            Our process is structured but never rigid. We adapt to the shape of every project — but the bones stay the same.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-4">
          {PROCESS_STEPS.map((s, i) => (
            <motion.div key={s.num} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.1 }} className="relative pt-6 border-t border-soft">
              <div className="absolute top-0 left-0 w-12 h-px dm-invert-bg" />
              <div className="font-mono text-[11px] uppercase tracking-wider text-tertiary mb-4">{s.num}</div>
              <h3 className="font-serif italic text-3xl text-primary-color mb-3">{s.title}</h3>
              <p className="text-secondary text-[14px] leading-relaxed">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
//  STUDIO
// ─────────────────────────────────────────────────────────────
function Studio() {
  return (
    <section id="studio" className="relative px-4 md:px-6 py-32 dm-bg-soft">
      <div className="max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-[1.2fr_1fr] gap-12 mb-20">
          <div>
            <div className="label mb-3">[ 05 / The Studio ]</div>
            <h2 className="font-serif text-5xl md:text-7xl text-primary-color leading-[0.95] mb-6">
              We thrive in <span className="italic">the chaos.</span>
            </h2>
            <p className="text-secondary text-[16px] leading-relaxed mb-4 max-w-xl">
              Chaos Studios is a small team of designers, writers, and engineers based in India. We build work for ambitious brands — from emerging startups to established culture brands.
            </p>
            <p className="text-secondary text-[16px] leading-relaxed max-w-xl">
              We believe the best work emerges from controlled chaos: real ideas, sharpened by craft, and shipped with care.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-px border border-soft self-end" style={{ backgroundColor: "var(--dm-border)" }}>
            {STUDIO_STATS.map((s) => (
              <div key={s.l} className="dm-card p-6">
                <div className="font-serif text-4xl md:text-5xl text-primary-color mb-2">{s.n}</div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-tertiary">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Client marquee */}
        <div className="border-t border-b border-soft py-6 overflow-hidden">
          <div className="label mb-4">Selected Clients</div>
          <div className="flex overflow-hidden">
            <div className="flex animate-marquee whitespace-nowrap shrink-0">
              {[...STUDIO_CLIENTS, ...STUDIO_CLIENTS, ...STUDIO_CLIENTS].map((c, i) => (
                <span key={i} className="font-serif italic text-2xl md:text-4xl text-primary-color mx-6 inline-flex items-center gap-6">
                  {c} <span className="text-[#e0f27e]">✦</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-16">
          {[
            { quote: "Don't you'11 crave creative chaos?", who: "Aishwary Pratap Singh", role: "Chief Marketing Officer" },
            { quote: "Weaponizing Chaos into culture.", who: "Aditya Vikram Singh", role: "Chief Operational Officer" },
            { quote: "Amidst the chaos, attention is the only currency.", who: "Srishti Singh", role: "Chief Executing Officer" },
          ].map((q) => (
            <motion.div key={q.who} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="p-6 border border-soft dm-card rounded-md">
              <p className="font-serif italic text-xl text-primary-color leading-snug mb-6">"{q.quote}"</p>
              <div className="font-mono text-[11px] uppercase tracking-wider">
                <div className="text-primary-color">{q.who}</div>
                <div className="text-tertiary normal-case mt-0.5">{q.role}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
//  CONTACT
// ─────────────────────────────────────────────────────────────
function Contact() {
  return (
    <section id="contact" className="relative px-4 md:px-6 py-32">
      <div className="max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-[1.2fr_1fr] gap-16">
          <div>
            <div className="label mb-3">[ 06 / Get in Touch ]</div>
            <h2 className="font-serif text-5xl md:text-7xl lg:text-8xl text-primary-color leading-[0.95] mb-8">
              Let's make<br />
              <span className="italic">something good.</span>
            </h2>

            <a
              href="https://mail.google.com/mail/?view=cm&to=chaosstudios2026@gmail.com"
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className="inline-flex items-center gap-3 font-serif italic text-xl md:text-3xl text-primary-color border-b pb-1 hover:gap-5 transition-all duration-300 break-all"
              style={{ borderColor: "var(--dm-primary)" }}
            >
              chaosstudios2026@gmail.com
              <ArrowUpRight size={24} strokeWidth={1.5} className="shrink-0" />
            </a>

            <div className="mt-10 flex flex-wrap gap-4">
              <a
                href="https://www.instagram.com/thechaosstudios_/"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="hover"
                className="group inline-flex items-center gap-2 px-4 py-2.5 border border-soft hover:border-current rounded-full transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-color">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
                <span className="font-mono text-[11px] uppercase tracking-wider text-primary-color">Instagram</span>
                <ArrowUpRight size={12} strokeWidth={2.5} className="text-tertiary group-hover:text-primary-color transition-colors" />
              </a>
              <a
                href="https://x.com/StudiosCha74917"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="hover"
                className="group inline-flex items-center gap-2 px-4 py-2.5 border border-soft hover:border-current rounded-full transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-primary-color">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                <span className="font-mono text-[11px] uppercase tracking-wider text-primary-color">Twitter / X</span>
                <ArrowUpRight size={12} strokeWidth={2.5} className="text-tertiary group-hover:text-primary-color transition-colors" />
              </a>
            </div>
          </div>

          <ContactForm />
        </div>
      </div>
    </section>
  );
}

function ContactForm() {
  const [form, setForm] = useState<InquiryFormData>({ name: "", email: "", project: "", budget: "10-25k" });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const success = await sendInquiryEmail(form);
    setSending(false);
    setSent(success);
    if (success) {
      // Reset form after successful send
      setForm({ name: "", email: "", project: "", budget: "10-25k" });
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      onSubmit={handleSubmit}
      className="border border-soft p-6 md:p-8 dm-card rounded-md space-y-6"
    >
      <div className="label-dark mb-2">Project Inquiry · 30 sec</div>

      <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Your full name" />
      <Field label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="you@company.com" type="email" />

      <div>
        <label className="label block mb-2">Budget Range</label>
        <div className="flex flex-wrap gap-2">
          {BUDGET_OPTIONS.map((b) => (
            <button
              key={b} type="button" data-cursor="hover"
              onClick={() => setForm({ ...form, budget: b })}
              className={`px-3 py-1.5 font-mono text-[11px] border rounded transition-colors ${
                form.budget === b ? "dm-invert-bg dm-invert-text" : "border-soft text-secondary hover:text-primary-color"
              }`}
              style={form.budget === b ? { borderColor: "var(--dm-invert)" } : {}}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label block mb-2">About the project</label>
        <textarea
          rows={4}
          value={form.project}
          onChange={(e) => setForm({ ...form, project: e.target.value })}
          placeholder="Tell us a little about what you're working on..."
          className="w-full bg-transparent border border-soft p-3 text-[14px] text-primary-color outline-none focus:border-current transition-colors resize-none placeholder:text-tertiary rounded"
        />
      </div>

      <button
        type="submit" data-cursor="hover"
        disabled={sending || sent}
        className="w-full dm-invert-bg dm-invert-text py-3 font-mono text-[11px] uppercase tracking-wider hover:bg-[#0084ff] hover:text-white transition-colors flex items-center justify-center gap-2 rounded disabled:opacity-70 disabled:cursor-not-allowed"
      >
        {sending ? "Sending..." : sent ? "Message Sent ✓" : "Send Inquiry"}
        {!sending && !sent && <ArrowRight size={14} strokeWidth={2.5} />}
      </button>
    </motion.form>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="label block mb-2">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent border-b border-soft py-2 text-[15px] text-primary-color outline-none focus:border-current transition-colors placeholder:text-tertiary"
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  PAGE LOAD INTRO
// ─────────────────────────────────────────────────────────────
function PageIntro() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 1400);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.9, ease: [0.85, 0, 0.15, 1] }}
          className="fixed inset-0 z-[9999] bg-[#232324] flex items-center justify-center"
        >
          <div className="font-mono text-white text-[12px] uppercase tracking-[0.3em] flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#e0f27e] animate-pulse" />
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              ChaosStudios®
            </motion.span>
            <span className="text-[#e0f27e] animate-blink">_</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─────────────────────────────────────────────────────────────
//  APP
// ─────────────────────────────────────────────────────────────
export default function App() {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [activeSection, setActiveSection] = useState("intro");
  const [dark, setDark] = useState(true);

  // Apply dark class on <html>
  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [dark]);

  // Active section tracking via IntersectionObserver
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && entry.intersectionRatio > 0.3) {
              setActiveSection(s.id);
            }
          });
        },
        { threshold: [0.3, 0.5, 0.7] }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const handleNavigate = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <ThemeCtx.Provider value={{ dark, toggle: () => setDark((d) => !d) }}>
      <div className="dm-bg dm-text min-h-screen relative">
        <PageIntro />
        <AmbientInteractions />
        <CustomCursor />
        <Header activeSection={activeSection} onNavigate={handleNavigate} />
        <SideMenu activeSection={activeSection} onNavigate={handleNavigate} />

        <main className="relative z-[1]">
          {false && <MacShowcase designs={DESIGNS} />}
          <Intro />
          <Work onOpen={setActiveProject} />
          <Services />
          <Process />
          <Studio />
          <Contact />
          <div className="h-24" />
        </main>

        <Footer onScrollUp={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
        <ProjectOverlay project={activeProject} onClose={() => setActiveProject(null)} />
      </div>
    </ThemeCtx.Provider>
  );
}
