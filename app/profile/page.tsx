"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Sun,
  Moon,
  ArrowLeft,
  Save,
  User,
  Mail,
  Calendar,
  MapPin,
  Wallet,
  Copy,
  Check,
} from "lucide-react";

// Theme type
type Theme = "light" | "dark";

function ThemeToggle({ isDark, onToggle }: { isDark: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
        isDark
          ? "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
          : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 ring-1 ring-neutral-200"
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

interface UserProfile {
  displayName: string;
  email: string;
  dateOfBirth: string;
  location: string;
  bio: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { ready, authenticated, user } = usePrivy();
  const walletAddress = user?.wallet?.address;
  const userEmail = user?.email?.address || user?.google?.email || user?.apple?.email || "";

  const [theme, setTheme] = useState<Theme>("dark");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  // Profile data
  const [profile, setProfile] = useState<UserProfile>({
    displayName: "",
    email: userEmail,
    dateOfBirth: "",
    location: "",
    bio: "",
  });

  const nameInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === "dark";
  const displayAddress = walletAddress
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : "";

  // Redirect to signin if not authenticated
  useEffect(() => {
    if (ready && !authenticated) {
      router.push("/signin");
    }
  }, [ready, authenticated, router]);

  // Fetch current profile
  const fetchProfile = useCallback(async () => {
    if (!walletAddress) return;

    try {
      const response = await fetch(`/api/profile?wallet=${walletAddress}`);
      const data = await response.json();

      if (data.success && data.profile) {
        setProfile({
          displayName: data.profile.display_name || "",
          email: data.profile.email || userEmail,
          dateOfBirth: data.profile.date_of_birth || "",
          location: data.profile.location || "",
          bio: data.profile.bio || "",
        });
      }
    } catch (err) {
      console.error("Failed to fetch profile:", err);
    }
  }, [walletAddress, userEmail]);

  useEffect(() => {
    if (authenticated && walletAddress) {
      fetchProfile();
    }
  }, [authenticated, walletAddress, fetchProfile]);

  // Update email when Privy user changes
  useEffect(() => {
    if (userEmail && !profile.email) {
      setProfile((prev) => ({ ...prev, email: userEmail }));
    }
  }, [userEmail, profile.email]);

  async function handleSave() {
    if (!walletAddress) return;

    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: walletAddress,
          ...profile,
        }),
      });

      if (response.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error("Failed to save profile:", err);
    } finally {
      setSaving(false);
    }
  }

  async function copyAddress() {
    if (walletAddress) {
      await navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  // Show loading while checking auth
  if (!ready || !authenticated) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? "bg-[#0a0a0a]" : "bg-[#f5f5f0]"}`}>
        <div className="flex items-center gap-3">
          <AmberLogo className="h-6 w-6 animate-pulse" />
          <span className={`text-sm ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 ${isDark ? "bg-[#0a0a0a] text-[#e5e5e5]" : "bg-[#f5f5f0] text-[#1a1a1a]"}`}>
      {/* Navigation */}
      <nav className={`sticky top-0 z-50 transition-colors duration-500 ${
        isDark ? "bg-[#0a0a0a]/90 backdrop-blur-sm" : "bg-[#f5f5f0]/90 backdrop-blur-sm"
      }`}>
        <div className="max-w-4xl mx-auto px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-2 hover:opacity-70 transition-opacity">
              <ArrowLeft className={`h-4 w-4 ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`} />
              <span className={`text-sm ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>Back to Dashboard</span>
            </Link>
          </div>
          <ThemeToggle isDark={isDark} onToggle={() => setTheme(isDark ? "light" : "dark")} />
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-8 py-12">
        <div className="mb-12">
          <h1 className={`text-3xl font-light mb-2 ${isDark ? "text-white" : "text-[#171717]"}`}>User Profile</h1>
          <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>
            Manage your personal information and account details.
          </p>
        </div>

        <div className="space-y-8">
          {/* Profile Header */}
          <Card className={`border-0 ${isDark ? "bg-[#141414]" : "bg-white"}`}>
            <CardContent className="pt-8">
              <div className="flex items-center gap-6">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center ${isDark ? "bg-amber-500/20" : "bg-amber-100"}`}>
                  <User className={`h-10 w-10 ${isDark ? "text-amber-500" : "text-amber-600"}`} />
                </div>
                <div className="flex-1">
                  <button
                    onClick={() => nameInputRef.current?.focus()}
                    className={`text-xl font-medium mb-1 text-left transition-colors ${
                      profile.displayName
                        ? isDark ? "text-white" : "text-[#171717]"
                        : isDark ? "text-amber-500 hover:text-amber-400" : "text-amber-600 hover:text-amber-500"
                    }`}
                  >
                    {profile.displayName || "Set your name →"}
                  </button>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={copyAddress}
                      className={`flex items-center gap-2 text-sm font-mono transition-colors ${
                        isDark ? "text-[#737373] hover:text-[#a3a3a3]" : "text-[#a3a3a3] hover:text-[#525252]"
                      }`}
                    >
                      <Wallet className="h-3 w-3" />
                      {displayAddress}
                      {copied ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Personal Information */}
          <Card className={`border-0 ${isDark ? "bg-[#141414]" : "bg-white"}`}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? "bg-blue-500/20" : "bg-blue-100"}`}>
                  <User className={`h-5 w-5 ${isDark ? "text-blue-500" : "text-blue-600"}`} />
                </div>
                <div>
                  <CardTitle className={isDark ? "text-white" : "text-[#171717]"}>Personal Information</CardTitle>
                  <CardDescription className={isDark ? "text-[#737373]" : "text-[#525252]"}>
                    Your basic profile information
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className={`flex items-center gap-2 ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                    <User className="h-4 w-4" />
                    Display Name
                  </Label>
                  <Input
                    ref={nameInputRef}
                    type="text"
                    placeholder="Enter your name"
                    value={profile.displayName}
                    onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                    className={`rounded-none ${isDark ? "bg-[#0a0a0a] border-[#333] text-white placeholder:text-[#525252]" : "bg-[#f5f5f0] border-[#d4d4d4] text-[#171717] placeholder:text-[#a3a3a3]"}`}
                  />
                </div>
                <div className="space-y-2">
                  <Label className={`flex items-center gap-2 ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                    <Mail className="h-4 w-4" />
                    Email
                  </Label>
                  <Input
                    type="email"
                    placeholder="Enter your email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className={`rounded-none ${isDark ? "bg-[#0a0a0a] border-[#333] text-white placeholder:text-[#525252]" : "bg-[#f5f5f0] border-[#d4d4d4] text-[#171717] placeholder:text-[#a3a3a3]"}`}
                  />
                </div>
                <div className="space-y-2">
                  <Label className={`flex items-center gap-2 ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                    <Calendar className="h-4 w-4" />
                    Date of Birth
                  </Label>
                  <Input
                    type="date"
                    value={profile.dateOfBirth}
                    onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                    className={`rounded-none ${isDark ? "bg-[#0a0a0a] border-[#333] text-white" : "bg-[#f5f5f0] border-[#d4d4d4] text-[#171717]"}`}
                  />
                </div>
                <div className="space-y-2">
                  <Label className={`flex items-center gap-2 ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                    <MapPin className="h-4 w-4" />
                    Location
                  </Label>
                  <Input
                    type="text"
                    placeholder="City, Country"
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className={`rounded-none ${isDark ? "bg-[#0a0a0a] border-[#333] text-white placeholder:text-[#525252]" : "bg-[#f5f5f0] border-[#d4d4d4] text-[#171717] placeholder:text-[#a3a3a3]"}`}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>Bio</Label>
                <textarea
                  placeholder="Tell us a bit about yourself..."
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  rows={4}
                  className={`w-full px-3 py-2 rounded-none border resize-none focus:outline-none focus:ring-1 ${
                    isDark
                      ? "bg-[#0a0a0a] border-[#333] text-white placeholder:text-[#525252] focus:ring-[#525252]"
                      : "bg-[#f5f5f0] border-[#d4d4d4] text-[#171717] placeholder:text-[#a3a3a3] focus:ring-[#a3a3a3]"
                  }`}
                />
              </div>
            </CardContent>
          </Card>

          {/* Account Details */}
          <Card className={`border-0 ${isDark ? "bg-[#141414]" : "bg-white"}`}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? "bg-purple-500/20" : "bg-purple-100"}`}>
                  <Wallet className={`h-5 w-5 ${isDark ? "text-purple-500" : "text-purple-600"}`} />
                </div>
                <div>
                  <CardTitle className={isDark ? "text-white" : "text-[#171717]"}>Account Details</CardTitle>
                  <CardDescription className={isDark ? "text-[#737373]" : "text-[#525252]"}>
                    Your connected wallet and account information
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className={`space-y-4 p-4 rounded-sm ${isDark ? "bg-[#0a0a0a]" : "bg-[#f5f5f0]"}`}>
                <div className="flex justify-between items-center">
                  <span className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Wallet Address</span>
                  <span className={`text-sm font-mono ${isDark ? "text-white" : "text-[#171717]"}`}>{displayAddress}</span>
                </div>
                <div className={`border-t ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}`} />
                <div className="flex justify-between items-center">
                  <span className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Account Type</span>
                  <span className={`text-sm ${isDark ? "text-white" : "text-[#171717]"}`}>
                    {userEmail ? "Email + Wallet" : "Wallet Only"}
                  </span>
                </div>
                <div className={`border-t ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}`} />
                <div className="flex justify-between items-center">
                  <span className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Member Since</span>
                  <span className={`text-sm ${isDark ? "text-white" : "text-[#171717]"}`}>
                    {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end pt-4">
            <Button
              onClick={handleSave}
              disabled={saving}
              className={`rounded-none px-8 h-11 text-sm font-medium ${
                isDark ? "bg-white text-black hover:bg-[#e5e5e5]" : "bg-[#1a1a1a] text-white hover:bg-[#333]"
              }`}
            >
              {saving ? (
                "Saving..."
              ) : saved ? (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Profile
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
