import { useMemo, useState } from "react";
import { Link } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Building2,
  ChevronRight,
  Compass,
  FileText,
  Globe,
  LifeBuoy,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

import AIChatBox from "../components/AIChatBox";

type Service = {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
  chips: string[];
};

const SERVICES: Service[] = [
  {
    id: "biz-portal",
    title: "Business Portal",
    description: "Unified access to shared services, requests, and company support flows.",
    category: "Business",
    icon: Building2,
    chips: ["Requests", "Approvals"],
  },
  {
    id: "logistics",
    title: "Logistics & Delivery",
    description: "Track shipments, manage pickups, and view delivery performance at a glance.",
    category: "Operations",
    icon: Truck,
    chips: ["Tracking", "Pickup"],
  },
  {
    id: "docs",
    title: "Documents & Policies",
    description: "Find official documents and policies with versioned references.",
    category: "Knowledge",
    icon: FileText,
    chips: ["Policy", "Templates"],
  },
  {
    id: "locations",
    title: "Branches & Locations",
    description: "Discover branches, service points, and navigation directions.",
    category: "Operations",
    icon: MapPin,
    chips: ["Map", "Hours"],
  },
  {
    id: "security",
    title: "Security & Access",
    description: "Request access, report issues, and review security guidelines.",
    category: "Governance",
    icon: ShieldCheck,
    chips: ["Access", "Compliance"],
  },
  {
    id: "support",
    title: "Help & Support",
    description: "Get help quickly with guided flows and direct contact options.",
    category: "Support",
    icon: LifeBuoy,
    chips: ["FAQ", "Tickets"],
  },
];

const CATEGORIES = ["All", "Business", "Operations", "Knowledge", "Governance", "Support"] as const;

export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [chatOpen, setChatOpen] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SERVICES.filter((s) => {
      const matchesCategory = category === "All" ? true : s.category === category;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.chips.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  return (
    <div className="min-h-screen bg-[radial-gradient(1200px_600px_at_25%_-10%,hsl(var(--primary)/0.18),transparent_60%),radial-gradient(900px_480px_at_90%_10%,hsl(var(--accent)/0.16),transparent_55%),linear-gradient(to_bottom,hsl(var(--background)),hsl(var(--background)))]">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/55">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div
              className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent ring-1 ring-primary/20 shadow-sm"
              data-testid="img-logo"
              aria-hidden="true"
            >
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <h1 className="font-[600] tracking-tight text-foreground" data-testid="text-app-title">
                  Saudi Post Shared Services
                </h1>
                <Badge variant="secondary" className="border-border/60" data-testid="badge-prototype">
                  Prototype
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground" data-testid="text-app-subtitle">
                A polished portal mockup with an embedded assistant.
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary" data-testid="nav-primary">
            <Button asChild variant="ghost" className="gap-2" data-testid="link-home">
              <Link href="/">
                <Compass className="h-4 w-4" /> Home
              </Link>
            </Button>
            <Button
              variant="ghost"
              className="gap-2"
              onClick={() => setChatOpen((v) => !v)}
              data-testid="button-toggle-chat"
            >
              <Bot className="h-4 w-4" /> Assistant
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-10">
        <section className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="space-y-6">
            <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-card/60 p-7 shadow-[0_18px_60px_-40px_hsl(var(--foreground)/0.45)] backdrop-blur">
              <div className="pointer-events-none absolute inset-0 opacity-[0.55] [background:radial-gradient(800px_280px_at_20%_0%,hsl(var(--primary)/0.25),transparent_55%),radial-gradient(700px_260px_at_80%_10%,hsl(var(--accent)/0.22),transparent_60%)]" />

              <div className="relative flex flex-col gap-5">
                <div className="flex items-center gap-2">
                  <Badge className="bg-primary/10 text-primary border-primary/20" data-testid="badge-status">
                    Ready
                  </Badge>
                  <Badge variant="outline" className="border-border/60" data-testid="badge-region">
                    KSA
                  </Badge>
                </div>

                <div className="space-y-2">
                  <h2
                    className="text-pretty text-3xl font-[650] leading-tight tracking-tight md:text-4xl"
                    data-testid="text-hero-title"
                  >
                    One portal for shared servicessearch, explore, and get help in seconds.
                  </h2>
                  <p className="max-w-2xl text-pretty text-base text-muted-foreground" data-testid="text-hero-description">
                    Browse key service areas and use the assistant to quickly locate the right process, document, or support path.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search services, policies, locations"
                      className="h-11 pl-9"
                      data-testid="input-search"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2" data-testid="group-filters">
                    {CATEGORIES.map((c) => {
                      const active = c === category;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCategory(c)}
                          className={
                            "rounded-full px-3 py-1.5 text-sm transition " +
                            (active
                              ? "bg-foreground text-background shadow-sm"
                              : "bg-muted/40 text-foreground hover:bg-muted/70")
                          }
                          data-testid={`button-filter-${c.toLowerCase()}`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Separator className="bg-border/60" />

                <div className="grid gap-3 md:grid-cols-2" data-testid="grid-services">
                  {filtered.map((s) => {
                    const Icon = s.icon;
                    return (
                      <Card
                        key={s.id}
                        className="group border-border/60 bg-card/70 shadow-none transition hover:-translate-y-0.5 hover:shadow-[0_18px_60px_-55px_hsl(var(--foreground)/0.55)]"
                        data-testid={`card-service-${s.id}`}
                      >
                        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
                          <div className="flex items-start gap-3">
                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-muted/50 ring-1 ring-border/60 transition group-hover:bg-muted" aria-hidden="true">
                              <Icon className="h-5 w-5 text-foreground/80" />
                            </div>
                            <div>
                              <h3 className="text-base font-[600] leading-tight" data-testid={`text-service-title-${s.id}`}>
                                {s.title}
                              </h3>
                              <p className="mt-1 text-sm text-muted-foreground" data-testid={`text-service-desc-${s.id}`}>
                                {s.description}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="mt-1 h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden="true" />
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex flex-wrap gap-2" data-testid={`row-service-chips-${s.id}`}>
                            {s.chips.map((chip) => (
                              <Badge
                                key={chip}
                                variant="secondary"
                                className="bg-muted/50"
                                data-testid={`badge-service-chip-${s.id}-${chip.toLowerCase().replace(/\s+/g, "-")}`}
                              >
                                {chip}
                              </Badge>
                            ))}
                            <Badge variant="outline" className="border-border/60" data-testid={`badge-service-category-${s.id}`}>
                              {s.category}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3" data-testid="grid-highlights">
              <Highlight
                icon={Globe}
                title="Centralized"
                description="A single place for common services across teams."
                testIdPrefix="highlight-central"
              />
              <Highlight
                icon={FileText}
                title="Up-to-date"
                description="Policies and templates surfaced with clear labels."
                testIdPrefix="highlight-uptodate"
              />
              <Highlight
                icon={MapPin}
                title="Location-aware"
                description="Explore branches and service points quickly."
                testIdPrefix="highlight-location"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-3xl border border-border/60 bg-card/60 p-5 backdrop-blur">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-[650] tracking-tight" data-testid="text-assistant-title">
                    Assistant
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground" data-testid="text-assistant-subtitle">
                    Ask about services, documents, or support.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  className="gap-2"
                  onClick={() => setChatOpen((v) => !v)}
                  data-testid="button-collapse-assistant"
                >
                  <Bot className="h-4 w-4" />
                  {chatOpen ? "Hide" : "Show"}
                </Button>
              </div>

              <AnimatePresence initial={false}>
                {chatOpen ? (
                  <motion.div
                    key="chat"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="mt-4"
                    data-testid="panel-assistant"
                  >
                    <AIChatBox />
                  </motion.div>
                ) : (
                  <motion.div
                    key="collapsed"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="mt-4 rounded-2xl border border-border/60 bg-muted/25 p-4"
                    data-testid="panel-assistant-collapsed"
                  >
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center rounded-xl bg-muted/50 ring-1 ring-border/60" aria-hidden="true">
                        <Bot className="h-4 w-4 text-foreground/80" />
                      </div>
                      <div>
                        <p className="text-sm font-[600]" data-testid="text-assistant-collapsed-title">
                          Assistant is hidden
                        </p>
                        <p className="text-xs text-muted-foreground" data-testid="text-assistant-collapsed-desc">
                          Tap Show to continue the conversation.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="rounded-3xl border border-border/60 bg-card/60 p-5 backdrop-blur">
              <h3 className="text-base font-[650] tracking-tight" data-testid="text-quick-actions">
                Quick actions
              </h3>
              <div className="mt-4 grid gap-2">
                <Button variant="outline" className="justify-between" data-testid="button-action-find-branch">
                  Find a branch <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="justify-between" data-testid="button-action-track">
                  Track a shipment <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="justify-between" data-testid="button-action-open-support">
                  Open a support request <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground" data-testid="text-quick-actions-note">
                Prototype note: actions are UI-only in this mockup.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 bg-background/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-muted-foreground" data-testid="text-footer">
            Saudi Post Shared Services  UI prototype
          </p>
          <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="row-footer-meta">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span data-testid="text-footer-location">Riyadh</span>
            <span aria-hidden="true"></span>
            <span data-testid="text-footer-status">Online</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Highlight({
  icon: Icon,
  title,
  description,
  testIdPrefix,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  testIdPrefix: string;
}) {
  return (
    <div
      className="rounded-2xl border border-border/60 bg-card/60 p-4 shadow-none backdrop-blur"
      data-testid={`card-${testIdPrefix}`}
    >
      <div className="flex items-start gap-3">
        <div
          className="grid h-10 w-10 place-items-center rounded-xl bg-muted/50 ring-1 ring-border/60"
          aria-hidden="true"
          data-testid={`img-${testIdPrefix}-icon`}
        >
          <Icon className="h-5 w-5 text-foreground/80" />
        </div>
        <div>
          <p className="text-sm font-[650]" data-testid={`text-${testIdPrefix}-title`}>
            {title}
          </p>
          <p className="mt-1 text-sm text-muted-foreground" data-testid={`text-${testIdPrefix}-desc`}>
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
