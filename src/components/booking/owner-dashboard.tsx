"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  TrendingUp,
  CalendarDays,
  Users,
  Euro,
  Clock,
  MoreHorizontal,
  Phone,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Mail,
  MessageCircle,
  Webhook,
  ArrowLeft,
  BarChart3,
  type LucideIcon,
} from "lucide-react";
import type { ShopPublic } from "@/lib/types";
import { OwnerLogin } from "./owner-login";

interface DashboardData {
  shop: { businessName: string; city: string; slug: string };
  stats: {
    todayCount: number;
    todayRevenue: number;
    weekCount: number;
    weekRevenue: number;
    monthCount: number;
  };
  statusCounts: { status: string; count: number }[];
  todayBookings: {
    id: string;
    serviceName: string;
    customerName: string;
    customerPhone: string;
    operatorName: string | null;
    date: string;
    durationMinutes: number;
    priceCents: number;
    status: string;
  }[];
  topServices: { name: string; count: number; revenue: number }[];
  recentNotifications: {
    type: string;
    channel: string;
    recipient: string;
    createdAt: string;
    payload: string;
  }[];
}

interface OwnerDashboardProps {
  shop: ShopPublic;
  onExit: () => void;
}

export function OwnerDashboard({ shop, onExit }: OwnerDashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(
        `/api/shops/${encodeURIComponent(shop.slug)}/dashboard`,
      );
      if (r.status === 401) {
        setData(null);
        setNeedsLogin(true);
        return;
      }
      if (!r.ok) throw new Error("Failed to load dashboard");
      setNeedsLogin(false);
      setData((await r.json()) as DashboardData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }, [shop.slug]);

  // Fetch on mount + whenever the shop changes. setState happens inside the
  // async function (after await), not synchronously in the effect body.
  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    void loadRef.current().catch(() => void 0);
  }, [shop.slug]);

  const signOut = async () => {
    await fetch("/api/owner/session", { method: "DELETE" });
    onExit();
  };

  if (needsLogin) return <OwnerLogin onSignedIn={load} onExit={onExit} />;
  if (loading && !data) return <DashboardSkeleton />;
  if (error && !data) {
    return (
      <Card className="border-destructive/40">
        <CardContent className="py-10 text-center">
          <p className="font-semibold">Dashboard unavailable</p>
          <p className="text-sm text-muted-foreground mt-1">{error}</p>
          <Button onClick={load} variant="outline" className="mt-4 gap-1.5">
            <RefreshCw className="h-4 w-4" /> Retry
          </Button>
        </CardContent>
      </Card>
    );
  }
  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className="grid h-8 w-8 place-items-center rounded-lg"
              style={{
                background: "var(--brand-primary)",
                color: "var(--brand-primary-contrast)",
              }}
            >
              <BarChart3 className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-bold">Owner dashboard</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Operations overview for {data.shop.businessName} · {data.shop.city}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load} className="gap-1.5">
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
          <Button variant="ghost" size="sm" onClick={signOut} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={CalendarDays}
          label="Bookings today"
          value={String(data.stats.todayCount)}
          accent="primary"
          sub={`${data.stats.weekCount} this week`}
        />
        <KpiCard
          icon={Euro}
          label="Revenue today"
          value={formatPrice(data.stats.todayRevenue)}
          accent="primary"
          sub={`${formatPrice(data.stats.weekRevenue)} this week`}
        />
        <KpiCard
          icon={Users}
          label="Clients (30 days)"
          value={String(data.stats.monthCount)}
          accent="secondary"
          sub="unique clients served"
        />
        <KpiCard
          icon={TrendingUp}
          label="Confirmation rate"
          value={`${confirmRate(data.statusCounts)}%`}
          accent="secondary"
          sub="bookings kept"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Today's schedule */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
              Today's schedule
            </CardTitle>
            <CardDescription>
              {data.todayBookings.length} {pluralize("appointment", data.todayBookings.length)} scheduled
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.todayBookings.length === 0 ? (
              <div className="text-center py-10 text-sm text-muted-foreground">
                <CalendarDays className="h-10 w-10 mx-auto mb-2 opacity-30" />
                No appointments today.
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {data.todayBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center gap-3 rounded-xl border bg-card p-3 hover:border-[var(--brand-ring)] transition-colors"
                  >
                    <div
                      className="flex flex-col items-center justify-center h-14 w-14 shrink-0 rounded-lg"
                      style={{
                        background: "var(--brand-primary-soft)",
                        color: "var(--brand-primary)",
                      }}
                    >
                      <span className="text-base font-bold tabular-nums leading-none">
                        {new Date(b.date).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "UTC",
                        })}
                      </span>
                      <span className="text-[10px] mt-0.5">
                        {b.durationMinutes}min
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{b.customerName}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {b.serviceName}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {b.operatorName && (
                          <span className="text-[11px] text-muted-foreground">
                            with {b.operatorName}
                          </span>
                        )}
                        <span className="text-[11px] font-medium text-[var(--brand-primary)]">
                          {formatPrice(b.priceCents)}
                        </span>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <a
                            href={`https://wa.me/${b.customerPhone.replace(/[^\d]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="gap-2"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> Message customer
                          </a>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2">
                          <Phone className="h-3.5 w-3.5" /> Call {b.customerPhone}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right column: status + top services */}
        <div className="space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Booking status</CardTitle>
              <CardDescription>Last 30 days</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.statusCounts.map((s) => (
                <div key={s.status} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 capitalize">
                    {statusIcon(s.status)}
                    {statusLabel(s.status)}
                  </span>
                  <span className="font-semibold tabular-nums">{s.count}</span>
                </div>
              ))}
              {data.statusCounts.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-3">
                  No data
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Top services</CardTitle>
              <CardDescription>Most requested (30 days)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.topServices.map((s, i) => {
                const maxCount = data.topServices[0]?.count || 1;
                return (
                  <div key={s.name}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="grid h-5 w-5 place-items-center rounded text-[10px] font-bold shrink-0"
                          style={{
                            background: "var(--brand-primary-soft)",
                            color: "var(--brand-primary)",
                          }}
                        >
                          {i + 1}
                        </span>
                        <span className="truncate">{s.name}</span>
                      </span>
                      <span className="text-xs text-muted-foreground shrink-0 ml-2">
                        {s.count}×
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${(s.count / maxCount) * 100}%`,
                          background: "var(--brand-primary)",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
              {data.topServices.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-3">
                  No data
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
            Recent notification activity
          </CardTitle>
          <CardDescription>B2B alerts &amp; B2C WhatsApp — last 10 events</CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentNotifications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No notifications yet.
            </p>
          ) : (
            <ScrollArea className="max-h-72">
              <div className="space-y-2 pr-2">
                {data.recentNotifications.map((n, i) => {
                  const parsed = safeParse(n.payload);
                  return (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-lg border bg-card p-2.5 text-xs"
                    >
                      <span className="mt-0.5 shrink-0">{channelIcon(n.channel)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant="outline"
                            className="text-[10px] gap-1"
                            style={badgeStyleForType(n.type)}
                          >
                            {labelForType(n.type)}
                          </Badge>
                          <span className="text-muted-foreground shrink-0">
                            {new Date(n.createdAt).toLocaleString("en-US", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                              timeZone: "Europe/Rome",
                            })}
                          </span>
                        </div>
                        <p className="text-muted-foreground mt-1">
                          A: <span className="font-medium text-foreground">{n.recipient}</span>
                        </p>
                        {parsed?.body && (
                          <p className="font-mono text-[11px] text-foreground/70 line-clamp-2 mt-1">
                            {parsed.body}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ---------- helpers ----------

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub: string;
  accent: "primary" | "secondary";
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold mt-1 tabular-nums truncate">{value}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{sub}</p>
          </div>
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg"
            style={{
              background: accent === "primary"
                ? "var(--brand-primary)"
                : "var(--brand-primary-soft)",
              color: accent === "primary"
                ? "var(--brand-primary-contrast)"
                : "var(--brand-primary)",
            }}
          >
            <Icon className="h-4 w-4" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

/** "appointment" (1) / "appointments" (else). */
function pluralize(word: string, count: number): string {
  return count === 1 ? word : `${word}s`;
}

function confirmRate(counts: { status: string; count: number }[]): number {
  const total = counts.reduce((s, c) => s + c.count, 0);
  if (total === 0) return 0;
  const kept = counts
    .filter((c) => c.status === "confirmed" || c.status === "rescheduled" || c.status === "completed")
    .reduce((s, c) => s + c.count, 0);
  return Math.round((kept / total) * 100);
}

function statusLabel(s: string): string {
  const map: Record<string, string> = {
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    rescheduled: "Rescheduled",
    completed: "Completed",
    noshow: "No-shows",
  };
  return map[s] ?? s;
}

function statusIcon(s: string) {
  if (s === "confirmed" || s === "rescheduled") {
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />;
  }
  if (s === "cancelled" || s === "noshow") {
    return <XCircle className="h-3.5 w-3.5 text-destructive" />;
  }
  return <Clock className="h-3.5 w-3.5 text-muted-foreground" />;
}

function labelForType(t: string): string {
  const map: Record<string, string> = {
    b2b_alert: "B2B Alert",
    b2c_confirmation: "Confirmation",
    b2c_reminder: "Reminder",
    b2c_cancellation: "Cancellation",
    b2c_rescheduled: "Rescheduled",
  };
  return map[t] ?? t;
}

function badgeStyleForType(t: string): React.CSSProperties {
  const map: Record<string, React.CSSProperties> = {
    b2b_alert: { color: "#b45309", borderColor: "#fde68a", background: "#fffbeb" },
    b2c_confirmation: { color: "#15803d", borderColor: "#bbf7d0", background: "#f0fdf4" },
    b2c_cancellation: { color: "#b91c1c", borderColor: "#fecaca", background: "#fef2f2" },
    b2c_rescheduled: { color: "#1d4ed8", borderColor: "#bfdbfe", background: "#eff6ff" },
    b2c_reminder: { color: "#6d28d9", borderColor: "#ddd6fe", background: "#f5f3ff" },
  };
  return map[t] ?? {};
}

function channelIcon(c: string) {
  if (c === "whatsapp") return <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />;
  if (c === "email") return <Mail className="h-3.5 w-3.5 text-amber-600" />;
  if (c === "webhook") return <Webhook className="h-3.5 w-3.5 text-sky-600" />;
  return null;
}

function safeParse(s: string): { body?: string } | null {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
