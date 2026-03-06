"use client";

import { useState, useEffect, useCallback } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Sun,
  Moon,
  ArrowLeft,
  Save,
  Wallet,
  Shield,
  Database,
  Bell,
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

interface BudgetSettings {
  totalBudget: number;
  perRequestLimit: number;
  dailyLimit: number;
}

interface ApiSettings {
  fundingData: boolean;
  marketAnalysis: boolean;
  whaleDataset: boolean;
}

interface NotificationSettings {
  emailNotifications: boolean;
  budgetAlerts: boolean;
  transactionAlerts: boolean;
}

export default function SettingsPage() {
  const router = useRouter();
  const { ready, authenticated, user } = usePrivy();
  const walletAddress = user?.wallet?.address;

  const [theme, setTheme] = useState<Theme>("dark");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Budget settings
  const [budgetSettings, setBudgetSettings] = useState<BudgetSettings>({
    totalBudget: 50,
    perRequestLimit: 5,
    dailyLimit: 50,
  });

  // API settings
  const [apiSettings, setApiSettings] = useState<ApiSettings>({
    fundingData: true,
    marketAnalysis: true,
    whaleDataset: false,
  });

  // Notification settings
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    emailNotifications: true,
    budgetAlerts: true,
    transactionAlerts: false,
  });

  const isDark = theme === "dark";

  // Redirect to signin if not authenticated
  useEffect(() => {
    if (ready && !authenticated) {
      router.push("/signin");
    }
  }, [ready, authenticated, router]);

  // Fetch current settings
  const fetchSettings = useCallback(async () => {
    if (!walletAddress) return;

    try {
      const response = await fetch(`/api/budget?wallet=${walletAddress}`);
      const data = await response.json();

      if (data.success && data.budget) {
        setBudgetSettings({
          totalBudget: data.budget.total_budget,
          perRequestLimit: data.budget.policy.per_request_limit,
          dailyLimit: data.budget.policy.daily_limit,
        });

        // Set API settings based on allowed_apis
        const allowedApis = data.budget.policy.allowed_apis || [];
        setApiSettings({
          fundingData: allowedApis.includes("funding-data"),
          marketAnalysis: allowedApis.includes("market-analysis"),
          whaleDataset: allowedApis.includes("whale-dataset"),
        });
      }
    } catch (err) {
      console.error("Failed to fetch settings:", err);
    }
  }, [walletAddress]);

  useEffect(() => {
    if (authenticated && walletAddress) {
      fetchSettings();
    }
  }, [authenticated, walletAddress, fetchSettings]);

  async function handleSave() {
    if (!walletAddress) return;

    setSaving(true);
    try {
      // Build allowed APIs list
      const allowedApis: string[] = [];
      if (apiSettings.fundingData) allowedApis.push("funding-data");
      if (apiSettings.marketAnalysis) allowedApis.push("market-analysis");
      if (apiSettings.whaleDataset) allowedApis.push("whale-dataset");

      const response = await fetch("/api/budget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: walletAddress,
          totalBudget: budgetSettings.totalBudget,
          policy: {
            per_request_limit: budgetSettings.perRequestLimit,
            daily_limit: budgetSettings.dailyLimit,
            allowed_apis: allowedApis,
          },
        }),
      });

      if (response.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
    } finally {
      setSaving(false);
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
          <h1 className={`text-3xl font-light mb-2 ${isDark ? "text-white" : "text-[#171717]"}`}>Settings</h1>
          <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>
            Manage your agent&apos;s spending limits, API access, and notifications.
          </p>
        </div>

        <div className="space-y-8">
          {/* Budget Settings */}
          <Card className={`border-0 ${isDark ? "bg-[#141414]" : "bg-white"}`}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? "bg-amber-500/20" : "bg-amber-100"}`}>
                  <Wallet className={`h-5 w-5 ${isDark ? "text-amber-500" : "text-amber-600"}`} />
                </div>
                <div>
                  <CardTitle className={isDark ? "text-white" : "text-[#171717]"}>Budget</CardTitle>
                  <CardDescription className={isDark ? "text-[#737373]" : "text-[#525252]"}>
                    Set spending limits for your agent
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>Total Budget (USDC)</Label>
                  <Input
                    type="number"
                    value={budgetSettings.totalBudget}
                    onChange={(e) => setBudgetSettings({ ...budgetSettings, totalBudget: parseFloat(e.target.value) || 0 })}
                    className={`rounded-none ${isDark ? "bg-[#0a0a0a] border-[#333] text-white" : "bg-[#f5f5f0] border-[#d4d4d4] text-[#171717]"}`}
                  />
                </div>
                <div className="space-y-2">
                  <Label className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>Per Request Limit (USDC)</Label>
                  <Input
                    type="number"
                    value={budgetSettings.perRequestLimit}
                    onChange={(e) => setBudgetSettings({ ...budgetSettings, perRequestLimit: parseFloat(e.target.value) || 0 })}
                    className={`rounded-none ${isDark ? "bg-[#0a0a0a] border-[#333] text-white" : "bg-[#f5f5f0] border-[#d4d4d4] text-[#171717]"}`}
                  />
                </div>
                <div className="space-y-2">
                  <Label className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>Daily Limit (USDC)</Label>
                  <Input
                    type="number"
                    value={budgetSettings.dailyLimit}
                    onChange={(e) => setBudgetSettings({ ...budgetSettings, dailyLimit: parseFloat(e.target.value) || 0 })}
                    className={`rounded-none ${isDark ? "bg-[#0a0a0a] border-[#333] text-white" : "bg-[#f5f5f0] border-[#d4d4d4] text-[#171717]"}`}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* API Access */}
          <Card className={`border-0 ${isDark ? "bg-[#141414]" : "bg-white"}`}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? "bg-emerald-500/20" : "bg-emerald-100"}`}>
                  <Database className={`h-5 w-5 ${isDark ? "text-emerald-500" : "text-emerald-600"}`} />
                </div>
                <div>
                  <CardTitle className={isDark ? "text-white" : "text-[#171717]"}>API Access</CardTitle>
                  <CardDescription className={isDark ? "text-[#737373]" : "text-[#525252]"}>
                    Choose which data APIs your agent can access
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className={`flex items-center justify-between py-4 border-b ${isDark ? "border-[#262626]" : "border-[#e5e5e5]"}`}>
                <div>
                  <p className={`font-medium ${isDark ? "text-white" : "text-[#171717]"}`}>Funding Data</p>
                  <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>AI startup funding rounds • $0.50/call</p>
                </div>
                <Switch
                  checked={apiSettings.fundingData}
                  onCheckedChange={(checked) => setApiSettings({ ...apiSettings, fundingData: checked })}
                />
              </div>
              <div className={`flex items-center justify-between py-4 border-b ${isDark ? "border-[#262626]" : "border-[#e5e5e5]"}`}>
                <div>
                  <p className={`font-medium ${isDark ? "text-white" : "text-[#171717]"}`}>Market Analysis</p>
                  <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Crypto market sentiment • $2.00/call</p>
                </div>
                <Switch
                  checked={apiSettings.marketAnalysis}
                  onCheckedChange={(checked) => setApiSettings({ ...apiSettings, marketAnalysis: checked })}
                />
              </div>
              <div className="flex items-center justify-between py-4">
                <div>
                  <p className={`font-medium ${isDark ? "text-white" : "text-[#171717]"}`}>Whale Dataset</p>
                  <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Large wallet movements • $200.00/call</p>
                </div>
                <Switch
                  checked={apiSettings.whaleDataset}
                  onCheckedChange={(checked) => setApiSettings({ ...apiSettings, whaleDataset: checked })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Policy Settings */}
          <Card className={`border-0 ${isDark ? "bg-[#141414]" : "bg-white"}`}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? "bg-blue-500/20" : "bg-blue-100"}`}>
                  <Shield className={`h-5 w-5 ${isDark ? "text-blue-500" : "text-blue-600"}`} />
                </div>
                <div>
                  <CardTitle className={isDark ? "text-white" : "text-[#171717]"}>Spending Policy</CardTitle>
                  <CardDescription className={isDark ? "text-[#737373]" : "text-[#525252]"}>
                    Configure how your agent handles spending decisions
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className={`p-4 rounded-sm ${isDark ? "bg-[#0a0a0a]" : "bg-[#f5f5f0]"}`}>
                <p className={`text-sm ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                  Your agent will automatically approve payments under ${budgetSettings.perRequestLimit.toFixed(2)} USDC.
                  Requests exceeding this limit will require your approval. Daily spending is capped at ${budgetSettings.dailyLimit.toFixed(2)} USDC.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card className={`border-0 ${isDark ? "bg-[#141414]" : "bg-white"}`}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? "bg-purple-500/20" : "bg-purple-100"}`}>
                  <Bell className={`h-5 w-5 ${isDark ? "text-purple-500" : "text-purple-600"}`} />
                </div>
                <div>
                  <CardTitle className={isDark ? "text-white" : "text-[#171717]"}>Notifications</CardTitle>
                  <CardDescription className={isDark ? "text-[#737373]" : "text-[#525252]"}>
                    Choose how you want to be notified
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className={`flex items-center justify-between py-4 border-b ${isDark ? "border-[#262626]" : "border-[#e5e5e5]"}`}>
                <div>
                  <p className={`font-medium ${isDark ? "text-white" : "text-[#171717]"}`}>Email Notifications</p>
                  <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Receive updates via email</p>
                </div>
                <Switch
                  checked={notificationSettings.emailNotifications}
                  onCheckedChange={(checked) => setNotificationSettings({ ...notificationSettings, emailNotifications: checked })}
                />
              </div>
              <div className={`flex items-center justify-between py-4 border-b ${isDark ? "border-[#262626]" : "border-[#e5e5e5]"}`}>
                <div>
                  <p className={`font-medium ${isDark ? "text-white" : "text-[#171717]"}`}>Budget Alerts</p>
                  <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Get notified when budget is low</p>
                </div>
                <Switch
                  checked={notificationSettings.budgetAlerts}
                  onCheckedChange={(checked) => setNotificationSettings({ ...notificationSettings, budgetAlerts: checked })}
                />
              </div>
              <div className="flex items-center justify-between py-4">
                <div>
                  <p className={`font-medium ${isDark ? "text-white" : "text-[#171717]"}`}>Transaction Alerts</p>
                  <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Get notified for each transaction</p>
                </div>
                <Switch
                  checked={notificationSettings.transactionAlerts}
                  onCheckedChange={(checked) => setNotificationSettings({ ...notificationSettings, transactionAlerts: checked })}
                />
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
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
