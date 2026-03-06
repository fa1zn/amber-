"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sun, Moon } from "lucide-react";

type Theme = "light" | "dark";

function ThemeToggle({ isDark, onToggle }: { isDark: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
        isDark
          ? "bg-white/5 text-neutral-400 hover:bg-white/10"
          : "bg-black/5 text-neutral-600 hover:bg-black/10"
      }`}
      aria-label="Toggle theme"
    >
      {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  );
}

function AmberLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="amberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path d="M12 2L4 8.5V15.5L12 22L20 15.5V8.5L12 2Z" fill="url(#amberGradient)" />
      <path d="M12 2L4 8.5V15.5L12 22L20 15.5V8.5L12 2Z" fill="none" stroke="#fbbf24" strokeWidth="0.5" strokeOpacity="0.5" />
      <path d="M12 6L8 9V15L12 18L16 15V9L12 6Z" fill="#fef3c7" fillOpacity="0.3" />
    </svg>
  );
}


export default function SignInPage() {
  const { ready, authenticated, login } = usePrivy();
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>("dark");
  const isDark = theme === "dark";

  useEffect(() => {
    if (ready && authenticated) {
      router.push("/dashboard");
    }
  }, [ready, authenticated, router]);

  const buttonBase = `w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl font-medium text-sm transition-all duration-200`;

  return (
    <div className={`min-h-screen transition-colors duration-500 ${
      isDark ? "bg-[#0a0a0a]" : "bg-[#f5f5f0]"
    }`}>
      {/* Subtle gradient background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full blur-3xl ${
          isDark ? "bg-amber-500/5" : "bg-amber-500/10"
        }`} />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 max-w-7xl mx-auto px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 hover:opacity-70 transition-opacity">
          <AmberLogo className="h-5 w-5" />
          <span className="text-amber-500 font-medium tracking-tight">amber</span>
        </Link>
        <ThemeToggle isDark={isDark} onToggle={() => setTheme(isDark ? "light" : "dark")} />
      </nav>

      {/* Main Content */}
      <main className="relative z-10 min-h-[calc(100vh-4rem)] flex items-center justify-center px-8">
        {/* Glass Card */}
        <div className={`w-full max-w-sm p-8 rounded-2xl backdrop-blur-xl ${
          isDark
            ? "bg-white/[0.03] border border-white/[0.08] shadow-2xl shadow-black/20"
            : "bg-white/60 border border-white/50 shadow-2xl shadow-black/5"
        }`}>
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <AmberLogo className="h-10 w-10" />
          </div>

          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className={`text-2xl font-light tracking-tight mb-2 ${
              isDark ? "text-white" : "text-[#171717]"
            }`}>
              Who are you?
            </h1>
            <p className={`text-sm ${
              isDark ? "text-white/50" : "text-black/50"
            }`}>
              Sign in to personalize your experience
            </p>
          </div>

          {/* Sign In Button */}
          <button
            onClick={() => login()}
            disabled={!ready}
            className={`${buttonBase} ${
              isDark
                ? "bg-white text-black hover:bg-white/90"
                : "bg-black text-white hover:bg-black/90"
            }`}
          >
            Continue
          </button>

          {/* Footer */}
          <p className={`text-xs text-center mt-6 leading-relaxed ${
            isDark ? "text-white/25" : "text-black/25"
          }`}>
            Your agent learns your preferences and acts on your behalf
          </p>
        </div>
      </main>
    </div>
  );
}
