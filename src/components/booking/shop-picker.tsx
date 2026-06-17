"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Scissors, MapPin, Sparkles, ArrowRight } from "lucide-react";
import type { ShopPublic } from "@/lib/types";
import { monogram } from "@/lib/brand";

interface ShopPickerProps {
  onSelect: (slug: string) => void;
}

export function ShopPicker({ onSelect }: ShopPickerProps) {
  const [shops, setShops] = useState<ShopPublic[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/shops")
      .then(async (r) => {
        if (!r.ok) throw new Error("Loading error");
        return r.json() as Promise<{ shops: ShopPublic[] }>;
      })
      .then((j) => setShops(j.shops))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Error"));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background/80 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">RispondiTu</p>
              <p className="text-xs text-muted-foreground leading-tight">
                Multi-tenant booking platform
              </p>
            </div>
          </div>
          <span className="text-xs text-muted-foreground hidden sm:inline">
            Choose a salon to begin
          </span>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-10">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1 text-xs text-muted-foreground mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            White-label · Multi-tenant · WhatsApp-ready
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Book at your trusted salon
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
            Each salon has its own branded page with custom colors, hours, and services. Select a shop to open its dynamic landing page.
          </p>
        </div>

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="pt-6 text-sm text-destructive">
              {error}
            </CardContent>
          </Card>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {!shops
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-12 w-12 rounded-xl" />
                    <Skeleton className="h-5 w-3/4 mt-2" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-16 w-full" />
                  </CardContent>
                </Card>
              ))
            : shops.map((shop) => (
                <ShopPickerCard key={shop.id} shop={shop} onSelect={onSelect} />
              ))}
        </div>
      </main>

      <footer className="mt-auto border-t bg-muted/30">
        <div className="mx-auto max-w-5xl px-4 py-6 text-center text-xs text-muted-foreground">
          RispondiTu · Multi-tenant SaaS for hair salons &amp; barbershops ·
          Fallback: PostgreSQL ➡️ Google Sheets ➡️ DEMO_SHOPS
        </div>
      </footer>
    </div>
  );
}

function ShopPickerCard({
  shop,
  onSelect,
}: {
  shop: ShopPublic;
  onSelect: (slug: string) => void;
}) {
  return (
    <Card
      className="group relative overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
      onClick={() => onSelect(shop.slug)}
    >
      <div
        className="h-24 w-full"
        style={{
          background: `linear-gradient(135deg, #${shop.primaryColor} 0%, #${shop.primaryColor}cc 60%, #${shop.secondaryColor} 100%)`,
        }}
      />
      <CardHeader className="-mt-10">
        <div
          className="grid h-16 w-16 place-items-center rounded-2xl text-xl font-bold shadow-md ring-4 ring-background"
          style={{
            background: `#${shop.primaryColor}`,
            color: `#${shop.accentTextColor}`,
          }}
        >
          {monogram(shop.businessName)}
        </div>
        <CardTitle className="text-lg mt-2">{shop.businessName}</CardTitle>
        <CardDescription className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" />
          {shop.city}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
          {shop.shortDescription}
        </p>
        <Button
          className="w-full mt-4 group-hover:gap-2 transition-all"
          style={{
            background: `#${shop.primaryColor}`,
            color: `#${shop.accentTextColor}`,
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(shop.slug);
          }}
        >
          Open page
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
