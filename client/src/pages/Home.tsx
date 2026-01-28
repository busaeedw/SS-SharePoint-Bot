import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, ExternalLink, Search, Sparkles } from "lucide-react";

import AIChatBox from "../components/AIChatBox";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

type ServiceCategory = {
  id: string;
  title: string;
};

type ServiceItem = {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  categoryId: string;
};

const CATEGORIES: ServiceCategory[] = [
  { id: "fleet", title: "خدمات إدارة الأسطول" },
  { id: "office", title: "خدمات إدارة المكاتب" },
  { id: "facilities", title: "خدمات صيانة ونظافة المرافق" },
  { id: "security", title: "خدمات الأمن والسلامة" },
  { id: "projects", title: "خدمات المشاريع الإنشائية" },
  { id: "contracts", title: "خدمات عقود المباني والأصول" },
  { id: "docs", title: "خدمات الوثائق والمطبوعات" },
];

const SERVICES: ServiceItem[] = [
  {
    id: "car-cleaning",
    categoryId: "fleet",
    titleAr: "تنظيف و غسيل سيارة و تكييف و تغيير إطارات و فرامل و فحوصات و بطارية",
    titleEn: "Car Cleaning, Washing, AC, Tire and Brake Change",
    descriptionAr:
      "خدمة شاملة لتنظيف وغسيل السيارات وصيانة التكييف وتغيير الإطارات والفرامل والفحوصات والبطارية",
  },
  {
    id: "incidents",
    categoryId: "fleet",
    titleAr: "حوادث و مشاكل أخرى",
    titleEn: "Incidents & Other Issues",
    descriptionAr: "الإبلاغ عن حادث أو مشكلة متعلقة بالمركبات وطلب الدعم اللازم",
  },
];

export default function Home() {
  const [activeCategoryId, setActiveCategoryId] = useState(CATEGORIES[0].id);
  const [query, setQuery] = useState("");

  const visibleServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SERVICES.filter((s) => {
      if (s.categoryId !== activeCategoryId) return false;
      if (!q) return true;
      return (
        s.titleAr.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.descriptionAr.toLowerCase().includes(q)
      );
    });
  }, [activeCategoryId, query]);

  const activeCategory = useMemo(
    () => CATEGORIES.find((c) => c.id === activeCategoryId) ?? CATEGORIES[0],
    [activeCategoryId]
  );

  return (
    <div
      className="min-h-screen bg-[hsl(var(--background))]"
      data-testid="page-home"
    >
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.70]"
        style={{
          backgroundImage:
            "radial-gradient(1200px 600px at 40% -10%, hsl(var(--primary) / 0.10), transparent 60%), radial-gradient(900px 460px at 95% 10%, hsl(var(--accent) / 0.08), transparent 60%), linear-gradient(to bottom, hsl(var(--background)), hsl(var(--background)))",
        }}
        aria-hidden="true"
      />

      <header className="py-8">
        <div className="mx-auto w-full max-w-6xl px-4 text-center">
          <h1
            className="text-balance text-3xl font-[800] tracking-tight md:text-4xl"
            data-testid="text-page-title"
          >
            خدمات البريد السعودي المشتركة
          </h1>
          <p
            className="mt-2 text-sm text-muted-foreground"
            data-testid="text-page-subtitle"
          >
            Saudi Post Shared Services Portal
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-10">
        <div className="grid gap-6 lg:grid-cols-[320px_1fr_320px]">
          {/* LEFT (RTL): Chat assistant */}
          <aside className="order-3 lg:order-1" data-testid="panel-left">
            <Card
              className="border-border/70 bg-card/80 shadow-sm"
              data-testid="card-assistant"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="grid h-9 w-9 place-items-center rounded-2xl bg-primary/10 ring-1 ring-primary/15"
                      aria-hidden="true"
                      data-testid="img-assistant-badge"
                    >
                      <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                    <div className="leading-tight">
                      <p
                        className="text-sm font-[800]"
                        data-testid="text-assistant-title"
                      >
                        مساعد الخدمات
                      </p>
                      <p
                        className="text-xs text-muted-foreground"
                        data-testid="text-assistant-subtitle"
                      >
                        اسأل عن الخدمات المتاحة
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="gap-2"
                    data-testid="button-assistant"
                  >
                    <Bot className="h-4 w-4" />
                    المساعد
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <AIChatBox />
              </CardContent>
            </Card>
          </aside>

          {/* CENTER: Selected category + services */}
          <section className="order-1 lg:order-2" data-testid="panel-center">
            <Card
              className="border-border/70 bg-card/85 shadow-sm"
              data-testid="card-center"
            >
              <CardHeader className="pb-4">
                <div className="space-y-1">
                  <h2
                    className="text-xl font-[800]"
                    data-testid="text-active-category-title"
                  >
                    {activeCategory.title}
                  </h2>
                  <p
                    className="text-sm text-muted-foreground"
                    data-testid="text-active-category-subtitle"
                  >
                    {activeCategory.title}
                  </p>
                </div>

                <div className="mt-4">
                  <div className="relative">
                    <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="ابحث داخل الخدمات…"
                      className="h-11 pr-9"
                      data-testid="input-center-search"
                    />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                <div className="space-y-4" data-testid="list-services">
                  <AnimatePresence initial={false}>
                    {visibleServices.map((s) => (
                      <motion.div
                        key={s.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        data-testid={`card-service-${s.id}`}
                      >
                        <Card className="border-border/70 bg-card shadow-none">
                          <CardHeader className="pb-2">
                            <h3
                              className="text-base font-[800]"
                              data-testid={`text-service-title-${s.id}`}
                            >
                              {s.titleAr}
                            </h3>
                            <p
                              className="text-xs text-muted-foreground"
                              data-testid={`text-service-title-en-${s.id}`}
                            >
                              {s.titleEn}
                            </p>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <p
                              className="text-sm text-muted-foreground"
                              data-testid={`text-service-desc-${s.id}`}
                            >
                              {s.descriptionAr}
                            </p>

                            <Separator className="my-4 bg-border/70" />

                            <Button
                              variant="secondary"
                              className="w-full justify-center gap-2"
                              data-testid={`button-request-service-${s.id}`}
                            >
                              اطلب الخدمة
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {visibleServices.length === 0 ? (
                    <div
                      className="rounded-2xl border border-border/70 bg-muted/20 p-6 text-center"
                      data-testid="empty-services"
                    >
                      <p className="text-sm font-[700]" data-testid="text-empty-title">
                        لا توجد نتائج
                      </p>
                      <p
                        className="mt-1 text-sm text-muted-foreground"
                        data-testid="text-empty-desc"
                      >
                        جرّب تغيير كلمة البحث أو اختر تصنيفاً آخر.
                      </p>
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          </section>

          {/* RIGHT: Categories list */}
          <aside className="order-2 lg:order-3" data-testid="panel-right">
            <Card
              className="border-border/70 bg-card/80 shadow-sm"
              data-testid="card-categories"
            >
              <CardHeader className="pb-3">
                <h3 className="text-base font-[800]" data-testid="text-categories-title">
                  الخدمات المتاحة
                </h3>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid gap-2" data-testid="list-categories">
                  {CATEGORIES.map((c) => {
                    const active = c.id === activeCategoryId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setActiveCategoryId(c.id)}
                        className={
                          "w-full rounded-xl px-4 py-2 text-sm font-[700] transition ring-1 " +
                          (active
                            ? "bg-primary/10 text-primary ring-primary/20"
                            : "bg-muted/10 text-foreground ring-border/70 hover:bg-muted/20")
                        }
                        data-testid={`button-category-${c.id}`}
                      >
                        {c.title}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>
    </div>
  );
}
