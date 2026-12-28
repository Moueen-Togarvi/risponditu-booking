"use client";

import { useCallback, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, Mail, Webhook, MessageCircle, Loader2 } from "lucide-react";
import type { ShopPublic } from "@/lib/types";

interface NotificationRow {
  type: string;
  channel: string;
  recipient: string;
  payload: string;
  createdAt: string;
}

export function NotificationLog({ shop }: { shop: ShopPublic }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [locked, setLocked] = useState(false);

  // Fetch is triggered from the open-change event handler (NOT an effect) so
  // we never call setState synchronously inside an effect body.
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/shops/${encodeURIComponent(shop.slug)}/notifications`);
      setLocked(r.status === 401);
      const j = r.ok ? await r.json() : { notifications: [] };
      setRows((j as { notifications: NotificationRow[] }).notifications ?? []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [shop.slug]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) void load();
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 bg-background/80 backdrop-blur">
          <Bell className="h-4 w-4" />
          <span className="hidden sm:inline">Notifications</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4" /> Notification log
          </SheetTitle>
          <SheetDescription>
            B2B owner alerts &amp; B2C WhatsApp — last 30 events for {shop.businessName}.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          {loading && (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading…
            </div>
          )}
          {!loading && rows.length === 0 && (
            <div className="py-10 text-center text-sm text-muted-foreground">
              {locked
                ? "Only the owner can see this. Open Navigate → Dashboard to sign in."
                : "No notifications yet. Make a booking to see it here."}
            </div>
          )}
          <div className="space-y-2 pb-4">
            {rows.map((n, i) => {
              const parsed = safeParse(n.payload);
              return (
                <div
                  key={i}
                  className="rounded-lg border bg-card p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge
                      variant="outline"
                      className="gap-1 text-[10px]"
                      style={badgeStyleForType(n.type)}
                    >
                      {iconForChannel(n.channel)}
                      {labelForType(n.type)}
                    </Badge>
                    <span className="text-muted-foreground">
                      {new Date(n.createdAt).toLocaleString("en-US", {
                        timeZone: "Europe/Rome",
                      })}
                    </span>
                  </div>
                  <p className="text-muted-foreground mb-1">
                    To: <span className="font-medium text-foreground">{n.recipient}</span>
                  </p>
                  <p className="font-mono text-[11px] text-foreground/80 line-clamp-4 whitespace-pre-wrap">
                    {parsed?.body ?? n.payload}
                  </p>
                  {parsed?.buttons && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {parsed.buttons.map(
                        (b: { id: string; title: string }) => (
                          <Badge key={b.id} variant="secondary" className="text-[10px]">
                            {b.title}
                          </Badge>
                        ),
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

function safeParse(s: string): { body?: string; buttons?: { id: string; title: string }[] } | null {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

function labelForType(t: string): string {
  const map: Record<string, string> = {
    b2b_alert: "B2B Alert",
    b2c_confirmation: "B2C Confirmation",
    b2c_reminder: "B2C Reminder",
    b2c_cancellation: "B2C Cancel",
    b2c_rescheduled: "B2C Rescheduled",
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

function iconForChannel(c: string) {
  if (c === "whatsapp") return <MessageCircle className="h-3 w-3" />;
  if (c === "email") return <Mail className="h-3 w-3" />;
  if (c === "webhook") return <Webhook className="h-3 w-3" />;
  return null;
}
