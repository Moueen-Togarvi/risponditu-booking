"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useShop } from "@/hooks/use-shop";
import { useUrlShopSlug, navigateToShop } from "@/hooks/use-url-shop-slug";
import { brandStyleAttribute, monogram } from "@/lib/brand";
import { ShopPicker } from "@/components/booking/shop-picker";
import { LandingView } from "@/components/booking/landing-view";
import { BookingFlow } from "@/components/booking/booking-flow";
import { ManageBookings } from "@/components/booking/manage-bookings";
import { OwnerDashboard } from "@/components/booking/owner-dashboard";
import { ReviewsView } from "@/components/booking/reviews-view";
import { NotificationLog } from "@/components/booking/notification-log";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronDown,
  Scissors,
  Home,
  CalendarPlus,
  ListChecks,
  Loader2,
  Store,
  AlertCircle,
  BarChart3,
  Moon,
  Sun,
  Star,
} from "lucide-react";
import { useTheme } from "next-themes";
import type { View, PreselectSlot } from "@/lib/types";

export default function HomePage() {
  // useSyncExternalStore: returns null on server + first hydration paint,
  // then the real `?shop_id=` value. Eliminates the hydration mismatch.
  const slug = useUrlShopSlug();
  const [view, setView] = useState<View>("landing");
  const [preselect, setPreselect] = useState<PreselectSlot | null>(null);

  const selectShop = useCallback((s: string | null) => {
    navigateToShop(s);
    setView("landing");
    setPreselect(null);
  }, []);

  const goBook = useCallback(() => {
    setPreselect(null);
    setView("booking");
  }, []);

  const goBookWithSlot = useCallback((p: PreselectSlot) => {
    setPreselect(p);
    setView("booking");
  }, []);

  const goManage = useCallback(() => setView("manage"), []);
  const goDashboard = useCallback(() => setView("dashboard"), []);
  const goReviews = useCallback(() => setView("reviews"), []);
  const goLanding = useCallback(() => {
    setView("landing");
    setPreselect(null);
  }, []);

  return (
    <AnimatePresence mode="wait">
      {slug ? (
        <motion.div
          key="shop-app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <ShopApp
            key={slug}
            slug={slug}
            view={view}
            setView={setView}
            preselect={preselect}
            onClearPreselect={() => setPreselect(null)}
            onBook={goBook}
            onBookWithSlot={goBookWithSlot}
            onManage={goManage}
            onDashboard={goDashboard}
            onReviews={goReviews}
            onLanding={goLanding}
            onChangeShop={() => selectShop(null)}
          />
        </motion.div>
      ) : (
        <motion.div
          key="shop-picker"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <ShopPicker onSelect={(s) => selectShop(s)} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ShopApp({
  slug,
  view,
  setView,
  preselect,
  onClearPreselect,
  onBook,
  onBookWithSlot,
  onManage,
  onDashboard,
  onReviews,
  onLanding,
  onChangeShop,
}: {
  slug: string;
  view: View;
  setView: (v: View) => void;
  preselect: PreselectSlot | null;
  onClearPreselect: () => void;
  onBook: () => void;
  onBookWithSlot: (p: PreselectSlot) => void;
  onManage: () => void;
  onDashboard: () => void;
  onReviews: () => void;
  onLanding: () => void;
  onChangeShop: () => void;
}) {
  const { data, loading, error } = useShop(slug);
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="min-h-screen flex flex-col"
      style={
        data
          ? brandStyleAttribute({
              primary: data.shop.primaryColor,
              secondary: data.shop.secondaryColor,
              accentText: data.shop.accentTextColor,
            })
          : undefined
      }
    >
      {/* ---------- Top bar ---------- */}
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onLanding}
            className="flex items-center gap-2 min-w-0 group"
          >
            <span
              className="grid h-9 w-9 place-items-center rounded-xl shrink-0 transition-transform group-hover:scale-105"
              style={{
                background: data ? `#${data.shop.primaryColor}` : "var(--primary)",
                color: data ? `#${data.shop.accentTextColor}` : "var(--primary-foreground)",
              }}
              aria-label="Home"
            >
              <Scissors className="h-4 w-4" />
            </span>
            <span className="min-w-0 text-left">
              <span className="block text-sm font-semibold leading-tight truncate">
                {data ? data.shop.businessName : "Loading…"}
              </span>
              <span className="block text-xs text-muted-foreground leading-tight truncate">
                RispondiTu · {data ? data.shop.city : ""}
              </span>
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            {data && <NotificationLog shop={data.shop} />}
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 bg-background/80 backdrop-blur"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle theme"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 bg-background/80 backdrop-blur">
                  <Home className="h-4 w-4" />
                  <span className="hidden sm:inline">Navigate</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Salon</DropdownMenuLabel>
                <DropdownMenuItem onClick={onLanding}>
                  <Store className="h-4 w-4 mr-2" /> Home
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onBook}>
                  <CalendarPlus className="h-4 w-4 mr-2" /> Book
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onManage}>
                  <ListChecks className="h-4 w-4 mr-2" /> My bookings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onReviews}>
                  <Star className="h-4 w-4 mr-2" /> Reviews
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Owner</DropdownMenuLabel>
                <DropdownMenuItem onClick={onDashboard}>
                  <BarChart3 className="h-4 w-4 mr-2" /> Dashboard
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onChangeShop}>
                  <Store className="h-4 w-4 mr-2" /> Change salon
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* ---------- Main ---------- */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:py-8">
        {loading && <LoadingState />}
        {error && !loading && <ErrorState error={error} onRetry={onChangeShop} />}
        {data && !loading && (
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {view === "landing" && (
                <LandingView
                  shop={data.shop}
                  services={data.services}
                  operators={data.operators}
                  onBook={onBook}
                  onManage={onManage}
                  onPickSlot={onBookWithSlot}
                  onSeeReviews={onReviews}
                />
              )}
              {view === "booking" && (
                <BookingFlow
                  shop={data.shop}
                  services={data.services}
                  operators={data.operators}
                  preselect={preselect}
                  onConsumePreselect={onClearPreselect}
                  onExit={onLanding}
                />
              )}
              {view === "manage" && <ManageBookings shop={data.shop} onExit={onLanding} />}
              {view === "dashboard" && <OwnerDashboard shop={data.shop} onExit={onLanding} />}
              {view === "reviews" && (
                <ReviewsView
                  shop={data.shop}
                  services={data.services}
                  onExit={onLanding}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="mt-auto border-t bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            {data && (
              <span
                className="grid h-6 w-6 place-items-center rounded-md text-[10px] font-bold"
                style={{
                  background: `#${data.shop.secondaryColor}`,
                  color: `#${data.shop.primaryColor}`,
                }}
              >
                {monogram(data.shop.businessName)}
              </span>
            )}
            <span>
              {data ? data.shop.businessName : "RispondiTu"} · powered by RispondiTu SaaS
            </span>
          </div>
          <span className="text-center sm:text-right">
            Multi-tenant · Fallback: PostgreSQL ➡️ Sheets ➡️ DEMO_SHOPS
          </span>
        </div>
      </footer>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl">
        <Skeleton className="h-56 w-full rounded-3xl" />
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

function ErrorState({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <Card className="border-destructive/40">
      <CardContent className="py-10 text-center">
        <AlertCircle className="h-10 w-10 mx-auto mb-3 text-destructive" />
        <p className="font-semibold">Impossibile caricare il salone</p>
        <p className="text-sm text-muted-foreground mt-1">{error}</p>
        <Button onClick={onRetry} variant="outline" className="mt-4 gap-1.5">
          <Loader2 className="h-4 w-4" /> Back to salons
        </Button>
      </CardContent>
    </Card>
  );
}
