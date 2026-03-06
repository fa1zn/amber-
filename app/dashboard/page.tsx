"use client";

import { useState, useEffect, useCallback } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Brain,
  CheckCircle,
  AlertCircle,
  Search,
  Shield,
  Database,
  Trash2,
  Sun,
  Moon,
  LogOut,
  User,
  Copy,
  Check,
  Settings,
} from "lucide-react";

// Budget data from Supabase
interface BudgetData {
  wallet_address: string;
  total_budget: number;
  spent: number;
  policy: {
    per_request_limit: number;
    daily_limit: number;
    allowed_apis: string[];
  };
}

// Theme type
type Theme = "light" | "dark";

// Simple circle toggle component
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

// Amber gemstone logo component
function AmberLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="amberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path
        d="M12 2L4 8.5V15.5L12 22L20 15.5V8.5L12 2Z"
        fill="url(#amberGradient)"
      />
      <path
        d="M12 2L4 8.5V15.5L12 22L20 15.5V8.5L12 2Z"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="0.5"
        strokeOpacity="0.5"
      />
      <path
        d="M12 6L8 9V15L12 18L16 15V9L12 6Z"
        fill="#fef3c7"
        fillOpacity="0.3"
      />
    </svg>
  );
}

interface Step {
  type:
    | "user_query"
    | "agent_thinking"
    | "api_discovery"
    | "policy_check"
    | "payment"
    | "data_received"
    | "agent_response"
    | "blocked";
  content: Record<string, unknown>;
  timestamp: string;
}

interface AgentResponse {
  success: boolean;
  steps: Step[];
  error?: string;
}

interface Stats {
  totalRuns: number;
  apisCalled: string[];
  totalSpent: number;
  costs: number[];
}

interface Transaction {
  id: string;
  timestamp: string;
  api: string;
  amount: number;
  token: string;
  txHash: string | null;
  status: "confirmed" | "pending" | "simulated";
}

function getStepIcon(type: Step["type"]) {
  const iconClass = "h-4 w-4";
  switch (type) {
    case "user_query": return <Search className={iconClass} />;
    case "agent_thinking": return <Brain className={iconClass} />;
    case "api_discovery": return <Database className={iconClass} />;
    case "policy_check": return <Shield className={iconClass} />;
    case "payment": return (
      <svg viewBox="0 0 24 24" fill="none" className={iconClass}>
        <path d="M12 2L4 8.5V15.5L12 22L20 15.5V8.5L12 2Z" fill="currentColor" />
      </svg>
    );
    case "data_received": return <Database className={iconClass} />;
    case "agent_response": return <CheckCircle className={iconClass} />;
    case "blocked": return <AlertCircle className={iconClass} />;
    default: return <Brain className={iconClass} />;
  }
}

function getStepTitle(type: Step["type"]) {
  switch (type) {
    case "user_query": return "Query";
    case "agent_thinking": return "Reasoning";
    case "api_discovery": return "Discovery";
    case "policy_check": return "Policy";
    case "payment": return "Payment";
    case "data_received": return "Data";
    case "agent_response": return "Response";
    case "blocked": return "Blocked";
    default: return "Step";
  }
}

function StepCard({ step, index, isDark = true }: { step: Step; index: number; isDark?: boolean }) {
  const isPayment = step.type === "payment";
  const isBlocked = step.type === "blocked";
  const content = step.content;

  return (
    <div className={`border-l pl-8 pb-10 relative transition-colors ${
      isPayment ? "border-amber-500" : isBlocked ? "border-red-500" : isDark ? "border-[#1a1a1a]" : "border-[#e5e5e5]"
    }`}>
      <div className={`absolute -left-1 top-0 w-2 h-2 rounded-full transition-colors ${
        isPayment ? "bg-amber-500" : isBlocked ? "bg-red-500" : isDark ? "bg-[#333]" : "bg-[#d4d4d4]"
      }`} />

      <div className="flex items-center gap-4 mb-4">
        <span className={`text-xs font-mono ${isDark ? "text-[#525252]" : "text-[#d4d4d4]"}`}>{String(index + 1).padStart(2, '0')}</span>
        <span className={`${isPayment ? "text-amber-500" : isBlocked ? "text-red-500" : isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>
          {getStepIcon(step.type)}
        </span>
        <span className={`font-medium ${isDark ? "text-white" : "text-[#1a1a1a]"}`}>{getStepTitle(step.type)}</span>
        {isPayment && (
          <span className="ml-auto text-amber-500 font-mono text-sm">
            +{String(content.amount)} {String(content.asset)}
          </span>
        )}
      </div>

      <div className={`text-sm space-y-3 ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>
        {step.type === "user_query" && (
          <p className={`italic ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>&ldquo;{String(content.query)}&rdquo;</p>
        )}

        {step.type === "agent_thinking" && (
          <>
            <p className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>{String(content.message)}</p>
            <p className={`text-xs leading-relaxed ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>{String(content.reasoning)}</p>
            <div className="flex gap-2 flex-wrap pt-2">
              <span className={`text-xs px-2 py-1 font-mono ${isDark ? "bg-[#141414] text-[#737373]" : "bg-[#f5f5f0] text-[#525252]"}`}>{String(content.action)}</span>
              {content.api ? <span className={`text-xs px-2 py-1 font-mono ${isDark ? "bg-[#141414] text-[#737373]" : "bg-[#f5f5f0] text-[#525252]"}`}>{String(content.api)}</span> : null}
              {content.cost !== null && content.cost !== undefined && (
                <span className="text-xs px-2 py-1 font-mono text-amber-500">${String(content.cost)}</span>
              )}
            </div>
          </>
        )}

        {step.type === "api_discovery" && (
          <div className="flex gap-2 flex-wrap">
            <span className={`text-xs px-2 py-1 font-mono ${isDark ? "bg-[#141414] text-[#a3a3a3]" : "bg-[#f5f5f0] text-[#525252]"}`}>
              {String(content.amount)} {String(content.asset)}
            </span>
            <span className={`text-xs px-2 py-1 font-mono ${isDark ? "bg-[#141414] text-[#737373]" : "bg-[#f5f5f0] text-[#a3a3a3]"}`}>
              {String(content.recipient).slice(0, 14)}...
            </span>
          </div>
        )}

        {step.type === "policy_check" && (
          <>
            <span className={`text-xs px-2 py-1 font-mono ${
              content.passed === true ? "text-emerald-500" : "text-red-500"
            }`}>
              {content.passed === true ? "✓ Passed" : "✗ Failed"}
            </span>
            <div className={`text-xs space-y-1 pt-1 font-mono ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>
              {content.perRequestCheck ? (
                <p>${String((content.perRequestCheck as Record<string, unknown>).cost)} / ${String((content.perRequestCheck as Record<string, unknown>).limit)} limit {(content.perRequestCheck as Record<string, unknown>).passed === true ? "✓" : "✗"}</p>
              ) : null}
              {content.dailyBudgetCheck ? (
                <p>${String((content.dailyBudgetCheck as Record<string, unknown>).remaining)} remaining {(content.dailyBudgetCheck as Record<string, unknown>).passed === true ? "✓" : "✗"}</p>
              ) : null}
            </div>
          </>
        )}

        {step.type === "payment" && (
          <>
            <p className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>Transaction sent to API provider</p>
            <p className={`text-xs ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>{String(content.note)}</p>
            {content.simulated === true && (
              <span className={`text-xs px-2 py-0.5 font-mono ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>simulated</span>
            )}
          </>
        )}

        {step.type === "data_received" && (
          <>
            <span className="text-xs font-mono text-emerald-500">{String(content.api)}</span>
            <pre className={`mt-3 text-xs p-5 overflow-auto max-h-40 font-mono ${
              isDark ? "bg-[#0a0a0a] text-[#737373] border border-[#1a1a1a]" : "bg-white text-[#525252] border border-[#e5e5e5]"
            }`}>
              {JSON.stringify(content.data, null, 2)}
            </pre>
          </>
        )}

        {step.type === "agent_response" && (
          <>
            <p className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>{String(content.message)}</p>
            {content.data && (
              <pre className={`mt-3 text-xs p-5 overflow-auto max-h-40 font-mono ${
                isDark ? "bg-[#0a0a0a] text-[#737373] border border-[#1a1a1a]" : "bg-white text-[#525252] border border-[#e5e5e5]"
              }`}>
                {JSON.stringify(content.data, null, 2)}
              </pre>
            )}
          </>
        )}

        {step.type === "blocked" && (
          <>
            <p className="text-red-500">{String(content.reason)}</p>
            {content.message && <p className={isDark ? "text-[#737373]" : "text-[#525252]"}>{String(content.message)}</p>}
          </>
        )}

        <p className={`text-xs font-mono pt-3 ${isDark ? "text-[#525252]" : "text-[#d4d4d4]"}`}>
          {new Date(step.timestamp).toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}

function LoadingSkeletons({ isDark = true }: { isDark?: boolean }) {
  return (
    <div className="space-y-8">
      {[1, 2, 3].map((i) => (
        <div key={i} className={`border-l pl-8 pb-8 ${isDark ? "border-[#1a1a1a]" : "border-[#e5e5e5]"}`}>
          <div className="flex items-center gap-4 mb-4">
            <Skeleton className={`h-3 w-6 ${isDark ? "bg-[#1a1a1a]" : "bg-[#e5e5e5]"}`} />
            <Skeleton className={`h-4 w-16 ${isDark ? "bg-[#1a1a1a]" : "bg-[#e5e5e5]"}`} />
          </div>
          <Skeleton className={`h-4 w-full mb-3 ${isDark ? "bg-[#1a1a1a]" : "bg-[#e5e5e5]"}`} />
          <Skeleton className={`h-4 w-2/3 ${isDark ? "bg-[#1a1a1a]" : "bg-[#e5e5e5]"}`} />
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { ready, authenticated, user, logout } = usePrivy();
  const walletAddress = user?.wallet?.address;

  // UI state
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats>({
    totalRuns: 0,
    apisCalled: [],
    totalSpent: 0,
    costs: [],
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [theme, setTheme] = useState<Theme>("dark");
  const [activeTab, setActiveTab] = useState<"agent" | "history">("agent");

  // Budget state from Supabase
  const [budgetData, setBudgetData] = useState<BudgetData | null>(null);
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const isDark = theme === "dark";
  const userEmail = user?.email?.address || user?.google?.email || user?.apple?.email;
  const displayAddress = walletAddress
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : "";
  const budgetLimit = budgetData?.total_budget ?? 5.0;
  const totalSpent = budgetData?.spent ?? stats.totalSpent;
  const budgetPercentage = Math.min((totalSpent / budgetLimit) * 100, 100);
  const avgCost = stats.costs.length > 0 ? stats.costs.reduce((a, b) => a + b, 0) / stats.costs.length : 0;

  // Redirect to signin if not authenticated
  useEffect(() => {
    if (ready && !authenticated) {
      router.push("/signin");
    }
  }, [ready, authenticated, router]);

  // Fetch budget and transactions when wallet connects
  const fetchBudgetData = useCallback(async () => {
    if (!walletAddress) return;

    setBudgetLoading(true);
    try {
      const response = await fetch(`/api/budget?wallet=${walletAddress}`);
      const data = await response.json();

      if (data.success) {
        setBudgetData(data.budget);
        if (data.transactions && data.transactions.length > 0) {
          setTransactions(
            data.transactions.map((tx: Record<string, unknown>) => ({
              id: tx.id as string,
              timestamp: tx.created_at as string,
              api: tx.api_endpoint as string,
              amount: tx.amount as number,
              token: tx.token as string,
              txHash: tx.tx_hash as string | null,
              status: tx.status as "confirmed" | "pending" | "simulated",
            }))
          );
        }
      }
    } catch (err) {
      console.error("Failed to fetch budget:", err);
    } finally {
      setBudgetLoading(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    if (authenticated && walletAddress) {
      fetchBudgetData();
    }
  }, [authenticated, walletAddress, fetchBudgetData]);

  function updateStatsFromSteps(responseSteps: Step[]) {
    let runCost = 0;
    let apiUsed: string | null = null;
    const newTransactions: Transaction[] = [];

    for (const step of responseSteps) {
      if (step.type === "payment") {
        const amount = Number(step.content.amount) || 0;
        runCost += amount;
        newTransactions.push({
          id: crypto.randomUUID(),
          timestamp: step.timestamp,
          api: apiUsed || "unknown",
          amount,
          token: String(step.content.asset || "USDC"),
          txHash: step.content.transactionHash ? String(step.content.transactionHash) : null,
          status: step.content.simulated === true ? "simulated" : "confirmed",
        });
      }
      if (step.type === "data_received" && step.content.api) {
        apiUsed = String(step.content.api);
        if (newTransactions.length > 0) newTransactions[newTransactions.length - 1].api = apiUsed;
      }
    }

    setStats((prev) => ({
      totalRuns: prev.totalRuns + 1,
      apisCalled: apiUsed ? [...new Set([...prev.apisCalled, apiUsed])] : prev.apisCalled,
      totalSpent: prev.totalSpent + runCost,
      costs: runCost > 0 ? [...prev.costs, runCost] : prev.costs,
    }));

    if (newTransactions.length > 0) setTransactions((prev) => [...newTransactions, ...prev]);
  }

  function clearHistory() { setTransactions([]); }

  async function copyAddress() {
    if (walletAddress) {
      await navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function truncateHash(hash: string): string {
    return hash.length <= 13 ? hash : `${hash.slice(0, 6)}...${hash.slice(-4)}`;
  }

  async function handleSubmit() {
    if (!query.trim() || !walletAddress) return;
    setLoading(true);
    setError(null);
    setSteps([]);

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, walletAddress }),
      });
      const data: AgentResponse = await response.json();
      if (!data.success && data.error) setError(data.error);
      else {
        setSteps(data.steps || []);
        updateStatsFromSteps(data.steps || []);
        fetchBudgetData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run agent");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.push("/");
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
        <div className="max-w-7xl mx-auto px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-3 hover:opacity-70 transition-opacity">
              <AmberLogo className="h-4 w-4" />
              <span className="text-amber-500 font-medium">amber</span>
            </Link>
            <span className={isDark ? "text-[#333]" : "text-[#d4d4d4]"}>/</span>
            <span className={`text-sm ${isDark ? "text-[#525252]" : "text-[#a3a3a3]"}`}>Dashboard</span>
          </div>
          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={`flex items-center gap-3 px-3 py-2 rounded-sm transition-colors ${
                    isDark ? "hover:bg-[#1a1a1a]" : "hover:bg-[#e5e5e5]"
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    isDark ? "bg-amber-500/20" : "bg-amber-100"
                  }`}>
                    <User className={`h-4 w-4 ${isDark ? "text-amber-500" : "text-amber-600"}`} />
                  </div>
                  <span className={`text-xs font-mono ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                    {displayAddress}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className={`w-72 rounded-none border ${
                  isDark ? "bg-[#141414] border-[#333] text-white" : "bg-white border-[#e5e5e5] text-[#171717]"
                }`}
              >
                <DropdownMenuLabel className="py-4">
                  <p className={`text-xs font-mono mb-1 ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>Account</p>
                  {userEmail && (
                    <p className="text-sm font-normal truncate">{userEmail}</p>
                  )}
                  {!userEmail && (
                    <p className={`text-sm font-normal ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>Wallet Connected</p>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator className={isDark ? "bg-[#333]" : "bg-[#e5e5e5]"} />
                <div className="px-2 py-3">
                  <p className={`text-xs font-mono mb-2 px-2 ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>Wallet Address</p>
                  <button
                    onClick={copyAddress}
                    className={`w-full flex items-center justify-between px-2 py-2 rounded-sm transition-colors ${
                      isDark ? "hover:bg-[#262626]" : "hover:bg-[#f5f5f0]"
                    }`}
                  >
                    <span className={`text-xs font-mono truncate ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                      {walletAddress}
                    </span>
                    {copied ? (
                      <Check className="h-3 w-3 text-emerald-500 flex-shrink-0 ml-2" />
                    ) : (
                      <Copy className={`h-3 w-3 flex-shrink-0 ml-2 ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`} />
                    )}
                  </button>
                </div>
                <DropdownMenuSeparator className={isDark ? "bg-[#333]" : "bg-[#e5e5e5]"} />
                <div className="px-2 py-3">
                  <div className="flex justify-between px-2 mb-2">
                    <span className={`text-xs ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>Budget Remaining</span>
                    <span className="text-xs font-mono text-amber-500">
                      {(budgetLimit - totalSpent).toFixed(2)} USDC
                    </span>
                  </div>
                  <div className="flex justify-between px-2">
                    <span className={`text-xs ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>Total Spent</span>
                    <span className={`text-xs font-mono ${isDark ? "text-white" : "text-[#171717]"}`}>
                      {totalSpent.toFixed(2)} USDC
                    </span>
                  </div>
                </div>
                <DropdownMenuSeparator className={isDark ? "bg-[#333]" : "bg-[#e5e5e5]"} />
                <DropdownMenuItem asChild>
                  <Link
                    href="/profile"
                    className={`mx-2 my-1 rounded-sm cursor-pointer flex items-center ${
                      isDark ? "text-[#a3a3a3] hover:text-white focus:bg-[#262626]" : "text-[#525252] hover:text-[#171717] focus:bg-[#f5f5f0]"
                    }`}
                  >
                    <User className="h-4 w-4 mr-2" />
                    User Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    href="/settings"
                    className={`mx-2 my-1 rounded-sm cursor-pointer flex items-center ${
                      isDark ? "text-[#a3a3a3] hover:text-white focus:bg-[#262626]" : "text-[#525252] hover:text-[#171717] focus:bg-[#f5f5f0]"
                    }`}
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className={isDark ? "bg-[#333]" : "bg-[#e5e5e5]"} />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className={`mx-2 my-2 rounded-sm cursor-pointer ${
                    isDark ? "text-[#a3a3a3] hover:text-white focus:bg-[#262626]" : "text-[#525252] hover:text-[#171717] focus:bg-[#f5f5f0]"
                  }`}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ThemeToggle isDark={isDark} onToggle={() => setTheme(isDark ? "light" : "dark")} />
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-16">
          {/* Left Column */}
          <div>
            {/* Editorial Tabs */}
            <div className={`flex gap-8 mb-12 border-b ${isDark ? "border-[#333]" : "border-[#d4d4d4]"}`}>
              <button
                onClick={() => setActiveTab("agent")}
                className={`relative pb-4 text-sm font-medium transition-colors ${
                  activeTab === "agent"
                    ? isDark ? "text-white" : "text-[#171717]"
                    : isDark ? "text-[#737373] hover:text-[#d4d4d4]" : "text-[#737373] hover:text-[#404040]"
                }`}
              >
                Agent
                {activeTab === "agent" && (
                  <span className="absolute bottom-0 left-0 right-0 h-px bg-current" />
                )}
              </button>
              <button
                onClick={() => setActiveTab("history")}
                className={`relative pb-4 text-sm font-medium transition-colors flex items-center gap-2 ${
                  activeTab === "history"
                    ? isDark ? "text-white" : "text-[#171717]"
                    : isDark ? "text-[#737373] hover:text-[#d4d4d4]" : "text-[#737373] hover:text-[#404040]"
                }`}
              >
                History
                {transactions.length > 0 && (
                  <span className={`text-xs ${isDark ? "text-[#737373]" : "text-[#737373]"}`}>
                    ({transactions.length})
                  </span>
                )}
                {activeTab === "history" && (
                  <span className="absolute bottom-0 left-0 right-0 h-px bg-current" />
                )}
              </button>
            </div>

            {/* Tab Content */}
            <div className="relative">
              {/* Agent Tab */}
              <div
                className={`transition-all duration-500 ease-out ${
                  activeTab === "agent"
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4 absolute inset-0 pointer-events-none"
                }`}
              >
                <div className="space-y-8">
                  {/* Query Input */}
                  <div>
                    <label className={`block text-xs font-mono mb-4 tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Query</label>
                    <Textarea
                      placeholder="What are the latest AI startup funding rounds?"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className={`min-h-[140px] resize-none rounded-none border-0 border-b transition-all duration-300 focus:ring-0 ${
                        isDark
                          ? "bg-transparent border-[#333] focus:border-[#525252] text-white placeholder:text-[#737373]"
                          : "bg-transparent border-[#d4d4d4] focus:border-[#a3a3a3] text-[#171717] placeholder:text-[#525252]"
                      }`}
                      onKeyDown={(e) => { if (e.key === "Enter" && e.metaKey) handleSubmit(); }}
                    />
                    <div className="flex justify-between items-center mt-6">
                      <span className={`text-xs font-mono ${isDark ? "text-[#737373]" : "text-[#737373]"}`}>⌘ + Enter</span>
                      <Button
                        onClick={handleSubmit}
                        disabled={loading || !query.trim()}
                        className={`rounded-none px-8 h-10 text-sm font-medium transition-all duration-300 ${
                          isDark
                            ? "bg-white text-black hover:bg-[#e5e5e5]"
                            : "bg-[#1a1a1a] text-white hover:bg-[#333]"
                        }`}
                      >
                        {loading ? "Running..." : "Run"}
                      </Button>
                    </div>
                  </div>

                  {/* Execution Trace */}
                  <div className="mt-16">
                    <label className={`block text-xs font-mono mb-8 tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Execution Trace</label>

                    {error && (
                      <div className={`border-l-2 border-red-500 pl-6 py-4 mb-8 ${isDark ? "bg-red-500/5" : "bg-red-50"}`}>
                        <p className="text-red-500 text-sm">{error}</p>
                      </div>
                    )}

                    {loading && <LoadingSkeletons isDark={isDark} />}

                    {!loading && steps.length === 0 && !error && (
                      <div className="py-20">
                        <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Run a query to see the execution trace</p>
                      </div>
                    )}

                    {!loading && steps.length > 0 && (
                      <div>
                        {steps.map((step, index) => (
                          <StepCard key={index} step={step} index={index} isDark={isDark} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* History Tab */}
              <div
                className={`transition-all duration-500 ease-out ${
                  activeTab === "history"
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4 absolute inset-0 pointer-events-none"
                }`}
              >
                <div className="flex items-center justify-between mb-6">
                  <label className={`text-xs font-mono tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>
                    Transactions
                  </label>
                  {transactions.length > 0 && (
                    <button
                      onClick={clearHistory}
                      className={`text-xs flex items-center gap-1 transition-colors ${
                        isDark ? "text-[#737373] hover:text-white" : "text-[#737373] hover:text-[#171717]"
                      }`}
                    >
                      <Trash2 className="h-3 w-3" /> Clear
                    </button>
                  )}
                </div>

                {transactions.length === 0 ? (
                  <div className="text-center py-16">
                    <p className={`text-sm ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>No transactions yet</p>
                  </div>
                ) : (
                  <TooltipProvider>
                    <Table>
                      <TableHeader>
                        <TableRow className={`hover:bg-transparent ${isDark ? "border-[#333]" : "border-[#d4d4d4]"}`}>
                          <TableHead className={`font-mono text-xs ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Time</TableHead>
                          <TableHead className={`font-mono text-xs ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>API</TableHead>
                          <TableHead className={`font-mono text-xs ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Amount</TableHead>
                          <TableHead className={`font-mono text-xs ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Hash</TableHead>
                          <TableHead className={`font-mono text-xs ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {transactions.map((tx) => (
                          <TableRow
                            key={tx.id}
                            className={`transition-colors ${
                              isDark ? "border-neutral-800/50 hover:bg-neutral-900/30" : "border-neutral-100 hover:bg-neutral-50"
                            }`}
                          >
                            <TableCell className={`font-mono text-sm ${isDark ? "text-neutral-300" : "text-neutral-600"}`}>
                              {new Date(tx.timestamp).toLocaleTimeString()}
                            </TableCell>
                            <TableCell className={`text-sm ${isDark ? "text-white" : "text-neutral-700"}`}>{tx.api}</TableCell>
                            <TableCell className="text-amber-500 font-mono text-sm">
                              {tx.amount.toFixed(2)} {tx.token}
                            </TableCell>
                            <TableCell>
                              {tx.txHash ? (
                                <Tooltip>
                                  <TooltipTrigger className={`font-mono text-xs transition-colors ${
                                    isDark ? "text-neutral-600 hover:text-neutral-400" : "text-neutral-400 hover:text-neutral-600"
                                  }`}>
                                    {truncateHash(tx.txHash)}
                                  </TooltipTrigger>
                                  <TooltipContent className={isDark ? "bg-neutral-900 border-neutral-800" : "bg-white border-neutral-200"}>
                                    <p className="font-mono text-xs">{tx.txHash}</p>
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                <span className={isDark ? "text-neutral-800" : "text-neutral-300"}>—</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <span className={`text-xs ${
                                tx.status === "confirmed" ? "text-emerald-500" : tx.status === "pending" ? "text-amber-500" : "text-neutral-500"
                              }`}>
                                {tx.status}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TooltipProvider>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className={`space-y-10 pl-8 border-l transition-colors duration-500 ${isDark ? "border-[#333]" : "border-[#d4d4d4]"}`}>
            {/* Budget */}
            <div>
              <label className={`block text-xs font-mono mb-5 tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Budget</label>
              {budgetLoading ? (
                <div className="space-y-4">
                  <Skeleton className={`h-1 w-full ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
                  <Skeleton className={`h-4 w-32 ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
                </div>
              ) : (
                <>
                  <div className={`h-1 w-full mb-4 ${isDark ? "bg-[#333]" : "bg-[#d4d4d4]"}`}>
                    <div
                      className="h-full bg-amber-500 transition-all duration-700 ease-out"
                      style={{ width: `${budgetPercentage}%` }}
                    />
                  </div>
                  <p className="text-sm">
                    <span className="text-amber-500 font-mono">{totalSpent.toFixed(2)}</span>
                    <span className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}> / {budgetLimit.toFixed(1)} USDC</span>
                  </p>
                </>
              )}
            </div>

            {/* Policy */}
            <div>
              <label className={`block text-xs font-mono mb-5 tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Active Policy</label>
              {budgetLoading ? (
                <div className="space-y-4">
                  <Skeleton className={`h-4 w-full ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
                  <Skeleton className={`h-4 w-full ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
                  <Skeleton className={`h-16 w-full mt-4 ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
                </div>
              ) : (
                <div className="space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>Max per tx</span>
                    <span className={`font-mono ${isDark ? "text-white" : "text-[#171717]"}`}>
                      {(budgetData?.policy.per_request_limit ?? 5).toFixed(2)} USDC
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={isDark ? "text-[#a3a3a3]" : "text-[#525252]"}>Daily limit</span>
                    <span className={`font-mono ${isDark ? "text-white" : "text-[#171717]"}`}>
                      {(budgetData?.policy.daily_limit ?? 50).toFixed(2)} USDC
                    </span>
                  </div>
                  <div className={`pt-5 border-t ${isDark ? "border-[#333]" : "border-[#d4d4d4]"}`}>
                    <span className={`text-xs ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>Allowed APIs</span>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {(budgetData?.policy.allowed_apis ?? ["funding-data", "market-analysis", "whale-dataset"]).map((api) => (
                        <span
                          key={api}
                          className={`text-xs px-2 py-1 font-mono ${
                            isDark ? "text-[#d4d4d4] bg-[#262626]" : "text-[#404040] bg-[#e5e5e0]"
                          }`}
                        >
                          {api}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Stats */}
            <div>
              <label className={`block text-xs font-mono mb-5 tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Stats</label>
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <p className={`text-2xl font-light tracking-tight ${isDark ? "text-white" : "text-[#171717]"}`}>{stats.totalRuns}</p>
                  <p className={`text-xs mt-1 ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>runs</p>
                </div>
                <div>
                  <p className={`text-2xl font-light tracking-tight ${isDark ? "text-white" : "text-[#171717]"}`}>{stats.apisCalled.length}</p>
                  <p className={`text-xs mt-1 ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>apis</p>
                </div>
                <div>
                  <p className="text-2xl font-light tracking-tight text-amber-500">{avgCost.toFixed(2)}</p>
                  <p className={`text-xs mt-1 ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>avg</p>
                </div>
              </div>
            </div>

            {/* Examples */}
            <div>
              <label className={`block text-xs font-mono mb-5 tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>Try</label>
              <div className="space-y-0">
                {[
                  "What are the latest AI startup funding rounds?",
                  "Give me crypto market sentiment analysis",
                  "Show me whale wallet movements",
                ].map((example, i) => (
                  <button
                    key={i}
                    onClick={() => setQuery(example)}
                    className={`w-full text-left py-4 text-sm transition-colors border-b ${
                      isDark
                        ? "text-[#d4d4d4] hover:text-white border-[#333]"
                        : "text-[#404040] hover:text-[#171717] border-[#d4d4d4]"
                    } last:border-0`}
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
