"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  CalendarDays,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  CalendarCheck,
  ListChecks,
  Scissors,
  Users,
  Star,
  ChevronRight,
} from "lucide-react";
import type { ShopPublic, ServicePublic, OperatorPublic, PreselectSlot } from "@/lib/types";
import { monogram } from "@/lib/brand";
import { NextSlotsWidget } from "./next-slots-widget";
import { ReviewsWidget } from "./reviews-widget";

const DAY_LABELS_IT = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface LandingViewProps {
  shop: ShopPublic;
  services: ServicePublic[];
  operators: OperatorPublic[];
  onBook: () => void;
  onManage: () => void;
  onPickSlot: (p: PreselectSlot) => void;
  onSeeReviews: () => void;
}

export function LandingView({
  shop,
  services,
  operators,
  onBook,
  onManage,
  onPickSlot,
  onSeeReviews,
}: LandingViewProps) {
  const waLink = `https://wa.me/${shop.whatsappPhone.replace(/[^\d]/g, "")}`;

  const groupedServices = services.reduce<Record<string, ServicePublic[]>>(
    (acc, s) => {
      const key = s.category ?? "Altri";
      (acc[key] ??= []).push(s);
      return acc;
    },
    {},
  );

  // Order weekly hours Mon→Sun for display
  const orderedHours = [...shop.weeklyHours].sort((a, b) => {
    const aOrder = a.dayOfWeek === 0 ? 7 : a.dayOfWeek;
    const bOrder = b.dayOfWeek === 0 ? 7 : b.dayOfWeek;
    return aOrder - bOrder;
  });

  return (
    <div className="space-y-8">
      {/* ---------- Hero / cover ---------- */}
      <section className="relative overflow-hidden rounded-3xl border shadow-sm">
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(135deg, #${shop.primaryColor} 0%, #${shop.primaryColor}d9 55%, #${shop.primaryColor}99 100%)`,
          }}
        />
        {/* decorative pattern, NOT an image, NOT AI-generated */}
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.4) 0, transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.25) 0, transparent 45%)",
          }}
        />
        <div className="relative px-6 sm:px-10 py-10 sm:py-14 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div
              className="grid h-20 w-20 sm:h-24 sm:w-24 shrink-0 place-items-center rounded-2xl text-3xl font-bold shadow-lg ring-4 ring-white/30"
              style={{
                background: `#${shop.secondaryColor}`,
                color: `#${shop.primaryColor}`,
              }}
            >
              {shop.logoUrl ? (
                <img
                  src={shop.logoUrl}
                  alt={shop.businessName}
                  className="h-full w-full object-cover rounded-2xl"
                />
              ) : (
                monogram(shop.businessName)
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Badge
                  variant="secondary"
                  className="border-0"
                  style={{
                    background: `#${shop.secondaryColor}`,
                    color: `#${shop.primaryColor}`,
                  }}
                >
                  <Star className="h-3 w-3 mr-1 fill-current" />
                  Partner salon
                </Badge>
                <span className="text-xs text-white/80">{shop.city}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
                {shop.businessName}
              </h1>
              <p className="mt-2 text-white/90 max-w-2xl text-sm sm:text-base">
                {shop.shortDescription}
              </p>
            </div>
          </div>

          {/* ---------- 3 Core CTAs ---------- */}
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <Button
              size="lg"
              className="h-auto py-4 justify-start text-left group bg-white/95 hover:bg-white text-stone-900 hover:gap-2 transition-all shadow-md"
              onClick={onBook}
            >
              <CalendarCheck className="h-5 w-5 mr-3 shrink-0" style={{ color: `#${shop.primaryColor}` }} />
              <span>
                <span className="block text-sm font-semibold">Book appointment</span>
                <span className="block text-xs font-normal text-stone-500">
                  Choose service, date and stylist
                </span>
              </span>
              <ChevronRight className="h-4 w-4 ml-auto opacity-50 group-hover:translate-x-1 transition-transform" />
            </Button>

            <Button
              size="lg"
              variant="outline"
              className="h-auto py-4 justify-start text-left group bg-white/10 border-white/40 text-white hover:bg-white/20 hover:text-white hover:gap-2 transition-all"
              onClick={onManage}
            >
              <ListChecks className="h-5 w-5 mr-3 shrink-0" />
              <span>
                <span className="block text-sm font-semibold">Manage my bookings</span>
                <span className="block text-xs font-normal text-white/70">
                  View, reschedule or cancel
                </span>
              </span>
              <ChevronRight className="h-4 w-4 ml-auto opacity-70 group-hover:translate-x-1 transition-transform" />
            </Button>

            <Button
              size="lg"
              variant="outline"
              asChild
              className="h-auto py-4 justify-start text-left group bg-white/10 border-white/40 text-white hover:bg-white/20 hover:text-white hover:gap-2 transition-all"
            >
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-5 w-5 mr-3 shrink-0" />
                <span>
                  <span className="block text-sm font-semibold">Chat on WhatsApp</span>
                  <span className="block text-xs font-normal text-white/70">
                    {shop.whatsappPhone}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 ml-auto opacity-70 group-hover:translate-x-1 transition-transform" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* ---------- Next available slots widget ---------- */}
      <NextSlotsWidget shop={shop} onPickSlot={onPickSlot} />

      {/* ---------- Info grid ---------- */}
      <section className="grid gap-5 lg:grid-cols-3">
        {/* Services */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Scissors className="h-5 w-5" style={{ color: `#${shop.primaryColor}` }} />
                Services
              </CardTitle>
              <CardDescription>
                {services.length} services available · online booking
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onBook} className="text-muted-foreground">
              Book <ChevronRight className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            {Object.entries(groupedServices).map(([cat, list]) => (
              <div key={cat}>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  {cat}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {list.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-start justify-between gap-3 rounded-xl border bg-card px-3 py-2.5 hover:border-foreground/20 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{s.name}</p>
                        {s.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {s.description}
                          </p>
                        )}
                        <p className="text-xs mt-1 flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatDuration(s.durationMinutes)}
                        </p>
                      </div>
                      <span
                        className="shrink-0 text-sm font-semibold px-2 py-1 rounded-md"
                        style={{
                          background: `#${shop.secondaryColor}`,
                          color: `#${shop.primaryColor}`,
                        }}
                      >
                        {s.priceFormatted}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Right column: hours + address + team */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarDays className="h-4 w-4" style={{ color: `#${shop.primaryColor}` }} />
                Opening hours
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {orderedHours.map((h) => (
                <div
                  key={h.dayOfWeek}
                  className="flex items-center justify-between text-sm py-1"
                >
                  <span className="text-muted-foreground">{DAY_LABELS_IT[h.dayOfWeek]}</span>
                  {h.isClosed ? (
                    <span className="text-xs font-medium text-muted-foreground/70">Closed</span>
                  ) : (
                    <span className="font-medium tabular-nums">
                      {h.openTime} – {h.closeTime}
                    </span>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4" style={{ color: `#${shop.primaryColor}` }} />
                Where to find us
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-medium">{shop.address}</p>
              <p className="text-muted-foreground">{shop.city}</p>
              <Separator className="my-2" />
              <p className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-3.5 w-3.5" /> {shop.whatsappPhone}
              </p>
            </CardContent>
          </Card>

          {shop.showOperator && operators.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4" style={{ color: `#${shop.primaryColor}` }} />
                  The team
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {operators.map((op) => (
                  <div key={op.id} className="flex items-center gap-3">
                    <div
                      className="grid h-10 w-10 place-items-center rounded-full text-sm font-semibold shrink-0"
                      style={{
                        background: `#${shop.secondaryColor}`,
                        color: `#${shop.primaryColor}`,
                      }}
                    >
                      {op.name
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{op.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{op.role}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Reviews widget */}
          <ReviewsWidget shop={shop} onSeeAll={onSeeReviews} />
        </div>
      </section>
    </div>
  );
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}
