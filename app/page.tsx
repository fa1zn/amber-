"use client";

import { useState } from "react";
import Link from "next/link";
import { Sun, Moon, Zap, Brain, CheckCircle, Database, Shield, Search, AlertCircle } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Theme type
type Theme = "light" | "dark";

// Step interface for execution trace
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

function getStepIcon(type: Step["type"], isDark: boolean) {
  const className = "h-4 w-4";
  switch (type) {
    case "user_query":
      return <Search className={className} />;
    case "agent_thinking":
      return <Brain className={className} />;
    case "api_discovery":
      return <Database className={className} />;
    case "policy_check":
      return <Shield className={className} />;
    case "payment":
      return <Zap className={`${className} text-amber-500`} />;
    case "data_received":
      return <Database className={className} />;
    case "agent_response":
      return <CheckCircle className={`${className} text-emerald-500`} />;
    case "blocked":
      return <AlertCircle className={`${className} text-red-500`} />;
    default:
      return <Brain className={className} />;
  }
}

function getStepTitle(type: Step["type"]) {
  switch (type) {
    case "user_query": return "Query Received";
    case "agent_thinking": return "Agent Reasoning";
    case "api_discovery": return "API Discovery";
    case "policy_check": return "Policy Check";
    case "payment": return "Payment Executed";
    case "data_received": return "Data Received";
    case "agent_response": return "Response Ready";
    case "blocked": return "Request Blocked";
    default: return "Processing";
  }
}

function LoadingSkeletons({ isDark }: { isDark: boolean }) {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <Card key={i} className={`border-0 ${isDark ? "bg-[#141414]" : "bg-white"}`}>
          <CardContent className="p-5">
            <div className="flex items-start gap-4">
              <Skeleton className={`h-6 w-12 rounded-full ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
              <div className="flex-1 space-y-3">
                <Skeleton className={`h-4 w-32 ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
                <Skeleton className={`h-3 w-full ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
                <Skeleton className={`h-3 w-2/3 ${isDark ? "bg-[#262626]" : "bg-[#e5e5e5]"}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function StepCard({ step, index, isDark }: { step: Step; index: number; isDark: boolean }) {
  const isPayment = step.type === "payment";
  const isBlocked = step.type === "blocked";
  const content = step.content;

  return (
    <Card className={`border-0 transition-all ${
      isPayment
        ? "border border-amber-500/50 bg-amber-500/5"
        : isBlocked
          ? "border border-red-500/50 bg-red-500/5"
          : isDark ? "bg-[#141414]" : "bg-white"
    }`}>
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <Badge
            variant="outline"
            className={`rounded-full px-3 py-1 font-mono text-xs ${
              isPayment
                ? "border-amber-500/50 text-amber-500"
                : isBlocked
                  ? "border-red-500/50 text-red-500"
                  : isDark ? "border-[#333] text-[#737373]" : "border-[#d4d4d4] text-[#737373]"
            }`}
          >
            {String(index + 1).padStart(2, '0')}
          </Badge>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {getStepIcon(step.type, isDark)}
              <span className={`font-medium ${isDark ? "text-white" : "text-[#171717]"}`}>
                {getStepTitle(step.type)}
              </span>
            </div>

            {/* Step-specific content */}
            {step.type === "user_query" && (
              <p className={`text-sm italic ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                &ldquo;{String(content.query)}&rdquo;
              </p>
            )}

            {step.type === "agent_thinking" && (
              <>
                <p className={`text-sm mb-2 ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                  {String(content.message)}
                </p>
                <p className={`text-xs leading-relaxed ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>
                  {String(content.reasoning)}
                </p>
                <div className="flex gap-2 flex-wrap mt-3">
                  {content.action && (
                    <Badge variant="outline" className={`text-xs font-mono ${isDark ? "border-[#333] text-[#a3a3a3]" : "border-[#d4d4d4] text-[#525252]"}`}>
                      {String(content.action)}
                    </Badge>
                  )}
                  {content.api && (
                    <Badge variant="outline" className={`text-xs font-mono ${isDark ? "border-[#333] text-[#a3a3a3]" : "border-[#d4d4d4] text-[#525252]"}`}>
                      {String(content.api)}
                    </Badge>
                  )}
                  {content.cost !== null && content.cost !== undefined && (
                    <Badge variant="outline" className="text-xs font-mono border-amber-500/50 text-amber-500">
                      ${String(content.cost)}
                    </Badge>
                  )}
                </div>
              </>
            )}

            {step.type === "api_discovery" && (
              <div className="flex gap-2 flex-wrap">
                <Badge variant="outline" className={`text-xs font-mono ${isDark ? "border-[#333] text-[#a3a3a3]" : "border-[#d4d4d4] text-[#525252]"}`}>
                  {String(content.amount)} {String(content.asset)}
                </Badge>
                <Badge variant="outline" className={`text-xs font-mono ${isDark ? "border-[#333] text-[#737373]" : "border-[#d4d4d4] text-[#a3a3a3]"}`}>
                  {String(content.recipient).slice(0, 14)}...
                </Badge>
              </div>
            )}

            {step.type === "policy_check" && (
              <>
                <Badge
                  variant="outline"
                  className={`text-xs font-mono ${content.passed ? "border-emerald-500/50 text-emerald-500" : "border-red-500/50 text-red-500"}`}
                >
                  {content.passed ? "✓ Passed" : "✗ Failed"}
                </Badge>
                <div className={`text-xs space-y-1 mt-3 font-mono ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>
                  {content.perRequestCheck && (
                    <p>${String((content.perRequestCheck as Record<string, unknown>).cost)} / ${String((content.perRequestCheck as Record<string, unknown>).limit)} limit</p>
                  )}
                  {content.dailyBudgetCheck && (
                    <p>${String((content.dailyBudgetCheck as Record<string, unknown>).remaining)} remaining today</p>
                  )}
                </div>
              </>
            )}

            {step.type === "payment" && (
              <>
                <p className={`text-sm mb-2 ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                  Transaction sent to API provider
                </p>
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="outline" className="text-xs font-mono border-amber-500/50 text-amber-500">
                    {String(content.amount)} {String(content.asset)}
                  </Badge>
                  {content.api && (
                    <Badge variant="outline" className={`text-xs font-mono ${isDark ? "border-[#333] text-[#a3a3a3]" : "border-[#d4d4d4] text-[#525252]"}`}>
                      {String(content.api)}
                    </Badge>
                  )}
                  {content.simulated && (
                    <Badge variant="outline" className={`text-xs font-mono ${isDark ? "border-[#333] text-[#737373]" : "border-[#d4d4d4] text-[#a3a3a3]"}`}>
                      simulated
                    </Badge>
                  )}
                </div>
              </>
            )}

            {step.type === "data_received" && (
              <>
                <Badge variant="outline" className="text-xs font-mono border-emerald-500/50 text-emerald-500 mb-3">
                  {String(content.api)}
                </Badge>
                <pre className={`text-xs p-4 overflow-auto max-h-32 font-mono rounded-sm ${
                  isDark ? "bg-[#0a0a0a] text-[#737373]" : "bg-[#f5f5f0] text-[#525252]"
                }`}>
                  {JSON.stringify(content.data, null, 2)}
                </pre>
              </>
            )}

            {step.type === "agent_response" && (
              <>
                <p className={`text-sm ${isDark ? "text-[#a3a3a3]" : "text-[#525252]"}`}>
                  {String(content.message)}
                </p>
                {content.data && (
                  <pre className={`mt-3 text-xs p-4 overflow-auto max-h-32 font-mono rounded-sm ${
                    isDark ? "bg-[#0a0a0a] text-[#737373]" : "bg-[#f5f5f0] text-[#525252]"
                  }`}>
                    {JSON.stringify(content.data, null, 2)}
                  </pre>
                )}
              </>
            )}

            {step.type === "blocked" && (
              <>
                <p className="text-sm text-red-500">{String(content.reason)}</p>
                {content.message && (
                  <p className={`text-xs mt-2 ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>
                    {String(content.message)}
                  </p>
                )}
              </>
            )}

            <p className={`text-xs font-mono mt-3 ${isDark ? "text-[#525252]" : "text-[#d4d4d4]"}`}>
              {new Date(step.timestamp).toLocaleTimeString()}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isDark = theme === "dark";

  async function handleRun() {
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setSteps([]);

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          walletAddress: "0xDEMO"
        }),
      });
      const data: AgentResponse = await response.json();

      if (!data.success && data.error) {
        setError(data.error);
      } else {
        setSteps(data.steps || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run agent");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 ${isDark ? "bg-[#0a0a0a] text-[#e5e5e5]" : "bg-[#f5f5f0] text-[#1a1a1a]"}`}>
      {/* Navigation */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-500 ${
        isDark ? "bg-[#0a0a0a]/90 backdrop-blur-sm" : "bg-[#f5f5f0]/90 backdrop-blur-sm"
      }`}>
        <div className="max-w-7xl mx-auto px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AmberLogo className="h-5 w-5" />
            <span className="text-amber-500 font-medium tracking-tight">amber</span>
          </div>
          <div className="flex items-center gap-6">
            <ThemeToggle isDark={isDark} onToggle={() => setTheme(isDark ? "light" : "dark")} />
            <Link
              href="/signin"
              className={`text-sm font-medium transition-colors ${
                isDark ? "text-[#a3a3a3] hover:text-white" : "text-[#737373] hover:text-[#1a1a1a]"
              }`}
            >
              Launch App →
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="min-h-screen flex flex-col justify-center px-8 pt-16">
        <div className="max-w-5xl mx-auto w-full">
          <p className={`text-xs font-mono mb-8 tracking-[0.2em] uppercase ${isDark ? "text-[#525252]" : "text-[#737373]"}`}>
            Agent Payment Infrastructure
          </p>
          <h1 className={`text-[clamp(2.5rem,8vw,6rem)] font-light leading-[1.05] tracking-[-0.03em] mb-10 ${isDark ? "text-white" : "text-[#171717]"}`}>
            Autonomous payments
            <br />
            <span className={isDark ? "text-[#525252]" : "text-[#a3a3a3]"}>for AI agents</span>
          </h1>
          <p className={`text-lg md:text-xl max-w-2xl leading-relaxed mb-14 ${isDark ? "text-[#a3a3a3]" : "text-[#404040]"}`}>
            Enable AI agents to make spending decisions with policy-controlled budgets
            and real-time blockchain settlement.
          </p>
          <div className="flex items-center gap-8">
            <Link
              href="/signin"
              className={`group text-sm font-medium tracking-wide transition-all ${
                isDark ? "text-white" : "text-[#1a1a1a]"
              }`}
            >
              Enter Application
              <span className="inline-block ml-2 group-hover:translate-x-1 transition-transform">→</span>
            </Link>
            <a href="#demo" className={`text-sm transition-colors ${isDark ? "text-[#525252] hover:text-[#a3a3a3]" : "text-[#a3a3a3] hover:text-[#525252]"}`}>
              Try the demo
            </a>
          </div>
        </div>

        <div className={`absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 ${isDark ? "text-[#737373]" : "text-[#a3a3a3]"}`}>
          <span className="text-[10px] font-mono tracking-[0.3em] uppercase">Scroll</span>
          <div className="w-px h-8 bg-current opacity-50" />
        </div>
      </section>

      {/* Interactive Demo Section */}
      <section id="demo" className={`py-40 px-8 border-t transition-colors duration-500 ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}`}>
        <div className="max-w-4xl mx-auto">
          <p className={`text-xs font-mono mb-6 tracking-[0.2em] uppercase ${isDark ? "text-[#525252]" : "text-[#737373]"}`}>
            <span className="text-amber-500">01</span> — Live Demo
          </p>
          <h2 className={`text-3xl md:text-4xl font-light leading-tight mb-4 tracking-[-0.02em] ${isDark ? "text-white" : "text-[#171717]"}`}>
            See it in action
          </h2>
          <p className={`mb-12 max-w-xl ${isDark ? "text-[#a3a3a3]" : "text-[#404040]"}`}>
            Run a query and watch the agent evaluate costs, check policies, execute payment, and return data.
          </p>

          {/* Query Input */}
          <div className="mb-8">
            <label className={`block text-xs font-mono mb-4 tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>
              Query
            </label>
            <Textarea
              placeholder="What are the latest AI startup funding rounds?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.metaKey) {
                  handleRun();
                }
              }}
              className={`min-h-[120px] resize-none rounded-none border-0 border-b transition-all duration-300 focus:ring-0 focus-visible:ring-0 ${
                isDark
                  ? "bg-transparent border-[#333] focus:border-[#525252] text-white placeholder:text-[#525252]"
                  : "bg-transparent border-[#d4d4d4] focus:border-[#a3a3a3] text-[#171717] placeholder:text-[#a3a3a3]"
              }`}
            />
            <div className="flex justify-between items-center mt-6">
              <span className={`text-xs font-mono ${isDark ? "text-[#525252]" : "text-[#a3a3a3]"}`}>
                ⌘ + Enter
              </span>
              <Button
                onClick={handleRun}
                disabled={loading || !query.trim()}
                className={`rounded-none px-8 h-10 text-sm font-medium transition-all duration-300 ${
                  isDark
                    ? "bg-[#333] text-white hover:bg-[#404040] disabled:bg-[#1a1a1a] disabled:text-[#525252]"
                    : "bg-[#333] text-white hover:bg-[#1a1a1a] disabled:bg-[#d4d4d4] disabled:text-[#a3a3a3]"
                }`}
              >
                {loading ? "Running..." : "Run"}
              </Button>
            </div>
          </div>

          {/* Example Queries */}
          <div className="mb-12">
            <p className={`text-xs font-mono mb-3 ${isDark ? "text-[#525252]" : "text-[#a3a3a3]"}`}>
              Try these:
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                "What are the latest AI startup funding rounds?",
                "Give me crypto market sentiment",
                "Show whale wallet movements",
              ].map((example) => (
                <button
                  key={example}
                  onClick={() => setQuery(example)}
                  className={`text-xs px-3 py-1.5 transition-colors ${
                    isDark
                      ? "text-[#737373] hover:text-white bg-[#141414] hover:bg-[#1a1a1a]"
                      : "text-[#525252] hover:text-[#171717] bg-white hover:bg-[#e5e5e5]"
                  }`}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {/* Execution Trace */}
          <div>
            <label className={`block text-xs font-mono mb-6 tracking-[0.15em] uppercase ${isDark ? "text-[#737373]" : "text-[#525252]"}`}>
              Execution Trace
            </label>

            {error && (
              <Card className={`border-0 mb-4 ${isDark ? "bg-red-500/10" : "bg-red-50"}`}>
                <CardContent className="p-4">
                  <p className="text-red-500 text-sm">{error}</p>
                </CardContent>
              </Card>
            )}

            {loading && <LoadingSkeletons isDark={isDark} />}

            {!loading && steps.length === 0 && !error && (
              <div className={`py-16 text-center border border-dashed rounded-sm ${
                isDark ? "border-[#333] text-[#525252]" : "border-[#d4d4d4] text-[#a3a3a3]"
              }`}>
                <p className="text-sm">Run a query to see the execution trace</p>
              </div>
            )}

            {!loading && steps.length > 0 && (
              <div className="space-y-4">
                {steps.map((step, index) => (
                  <StepCard key={index} step={step} index={index} isDark={isDark} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className={`py-40 px-8 border-t transition-colors duration-500 ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}`}>
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-20">
            <div>
              <p className={`text-xs font-mono mb-6 tracking-[0.2em] uppercase ${isDark ? "text-[#525252]" : "text-[#737373]"}`}>
                <span className="text-amber-500">02</span> — The Problem
              </p>
              <h2 className={`text-3xl md:text-4xl font-light leading-tight mb-8 tracking-[-0.02em] ${isDark ? "text-white" : "text-[#171717]"}`}>
                Agents are blocked by paywalls
              </h2>
              <p className={`leading-relaxed ${isDark ? "text-[#a3a3a3]" : "text-[#404040]"}`}>
                The best data sits behind API paywalls. Market feeds, proprietary datasets, premium intelligence.
                Agents can reason about what they need — but have no way to pay for it.
              </p>
            </div>
            <div>
              <p className={`text-xs font-mono mb-6 tracking-[0.2em] uppercase ${isDark ? "text-[#525252]" : "text-[#737373]"}`}>
                <span className="text-amber-500">03</span> — The Solution
              </p>
              <h2 className={`text-3xl md:text-4xl font-light leading-tight mb-8 tracking-[-0.02em] ${isDark ? "text-white" : "text-[#171717]"}`}>
                Give agents their own wallets
              </h2>
              <p className={`leading-relaxed ${isDark ? "text-[#a3a3a3]" : "text-[#404040]"}`}>
                Amber provisions wallets for agents with programmable spend policies. The agent evaluates
                if the data is worth the cost, then pays — or asks for approval when it exceeds its limits.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className={`py-40 px-8 border-t transition-colors duration-500 ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}`}>
        <div className="max-w-7xl mx-auto">
          <p className={`text-xs font-mono mb-6 tracking-[0.2em] uppercase ${isDark ? "text-[#525252]" : "text-[#737373]"}`}>
            <span className="text-amber-500">04</span> — Capabilities
          </p>
          <h2 className={`text-3xl md:text-4xl font-light leading-tight mb-20 max-w-2xl tracking-[-0.02em] ${isDark ? "text-white" : "text-[#171717]"}`}>
            The infrastructure layer for agent commerce
          </h2>

          <div className="grid md:grid-cols-3 gap-px">
            {[
              { title: "Intent Resolution", desc: "Agents evaluate data sources, compare pricing, and decide when the value justifies the cost" },
              { title: "Spend Governance", desc: "Define rules once — per-request caps, daily limits, approved vendors. The agent operates within bounds" },
              { title: "Hardware Custody", desc: "Keys live in Trusted Execution Environments. No human access. Cryptographic attestation on every tx" },
              { title: "Native HTTP 402", desc: "APIs return payment requirements inline. No SDKs. Pay-per-call at the protocol level" },
              { title: "Execution Transparency", desc: "Every decision logged: cost evaluated, policy checked, transaction signed. Full audit trail" },
              { title: "Sub-second Finality", desc: "Transactions settle on Base L2 in under a second. Costs measured in fractions of a cent" },
            ].map(({ title, desc }, i) => (
              <div
                key={title}
                className={`py-10 transition-colors duration-500 ${
                  i < 3 ? `border-b ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}` : ""
                } ${i % 3 !== 2 ? `md:border-r ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}` : ""} ${
                  i % 3 === 1 ? "md:px-10" : i % 3 === 2 ? "md:pl-10" : "md:pr-10"
                }`}
              >
                <h3 className={`font-medium mb-4 ${isDark ? "text-white" : "text-[#171717]"}`}>{title}</h3>
                <p className={`text-sm leading-relaxed ${isDark ? "text-[#a3a3a3]" : "text-[#404040]"}`}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className={`py-40 px-8 border-t transition-colors duration-500 ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}`}>
        <div className="max-w-4xl mx-auto text-center">
          <h2 className={`text-4xl md:text-5xl font-light leading-tight mb-10 tracking-[-0.02em] ${isDark ? "text-white" : "text-[#171717]"}`}>
            Ready to start?
          </h2>
          <p className={`text-lg mb-14 max-w-xl mx-auto ${isDark ? "text-[#a3a3a3]" : "text-[#404040]"}`}>
            Sign in to create your agent wallet, set spending policies, and start making autonomous payments.
          </p>
          <Link
            href="/signin"
            className={`inline-flex items-center gap-3 px-10 py-4 text-sm font-medium tracking-wide transition-all duration-300 ${
              isDark
                ? "bg-white text-black hover:bg-[#e5e5e5]"
                : "bg-[#1a1a1a] text-white hover:bg-[#333]"
            }`}
          >
            Launch Application
            <span>→</span>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className={`py-16 px-8 border-t transition-colors duration-500 ${isDark ? "border-[#262626]" : "border-[#d4d4d4]"}`}>
        <div className="max-w-7xl mx-auto flex items-center justify-center">
          <div className="flex items-center gap-3">
            <AmberLogo className="h-4 w-4" />
            <span className="text-amber-500 font-medium">amber</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
