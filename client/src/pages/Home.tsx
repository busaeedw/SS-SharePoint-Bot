import { Sparkles } from "lucide-react";
import AIChatBox from "../components/AIChatBox";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="min-h-screen bg-[hsl(var(--background))]" data-testid="page-home">
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(1200px 700px at 50% -5%, hsl(183 85% 35% / 0.13), transparent 55%), linear-gradient(to bottom, hsl(var(--background)), hsl(var(--background)))",
        }}
        aria-hidden="true"
      />

      {/* Banner */}
      <div className="w-full" data-testid="banner-shared-services">
        <img
          src="/shared-services-banner.webp"
          alt="الخدمات المشتركة - Shared Services"
          className="w-full object-cover"
          style={{ maxHeight: "260px", objectPosition: "center" }}
          width="1488"
          height="826"
          fetchPriority="high"
          data-testid="img-banner"
        />
      </div>

      {/* Title row */}
      <header className="py-6">
        <div className="mx-auto w-full max-w-2xl px-4">
          <div className="flex items-center justify-center gap-4">
            <img
              src="/spl-logo.png"
              alt="SPL Logo"
              className="h-14 w-14 shrink-0 rounded-2xl object-contain shadow-sm"
              data-testid="img-spl-logo"
            />
            <div className="text-center">
              <h1
                className="text-balance text-3xl font-[800] tracking-tight md:text-4xl"
                data-testid="text-page-title"
              >
                المساعد الذكي للخدمات المشتركة
              </h1>
              <p className="mt-2 text-sm text-muted-foreground" data-testid="text-page-subtitle">
                SPL Shared Services Intelligrnt Assistant
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 pb-10">
        <Card className="border-border/70 bg-card/80 shadow-sm" data-testid="card-assistant">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div
                className="grid h-9 w-9 place-items-center rounded-2xl bg-primary/10 ring-1 ring-primary/15"
                aria-hidden="true"
                data-testid="img-assistant-badge"
              >
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-[800]" data-testid="text-assistant-title">
                  مساعد الخدمات المشتركة الذكي
                </p>
                <p className="text-xs text-muted-foreground" data-testid="text-assistant-subtitle">
                  اسأل عن أي من الخدمات المشتركة في سبل
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <AIChatBox />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
