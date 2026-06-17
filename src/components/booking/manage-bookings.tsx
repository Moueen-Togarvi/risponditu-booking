"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  CalendarX2,
  Clock,
  User,
  Scissors,
  ArrowLeft,
  Phone,
  Loader2,
  CalendarClock,
} from "lucide-react";
import type { ShopPublic, BookingPublic } from "@/lib/types";

interface ManageBookingsProps {
  shop: ShopPublic;
  onExit: () => void;
}

export function ManageBookings({ shop, onExit }: ManageBookingsProps) {
  const { toast } = useToast();
  const [phone, setPhone] = useState("");
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bookings, setBookings] = useState<BookingPublic[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const runSearch = async () => {
    if (!phone.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const r = await fetch(
        `/api/shops/${encodeURIComponent(shop.slug)}/bookings?phone=${encodeURIComponent(phone.trim())}`,
      );
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Error");
      setBookings(j.bookings);
    } catch (e) {
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Network error",
        variant: "destructive",
      });
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const cancel = async (id: string) => {
    setBusyId(id);
    try {
      const r = await fetch(
        `/api/shops/${encodeURIComponent(shop.slug)}/bookings/${id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "cancel" }),
        },
      );
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Error");
      setBookings((prev) => prev.filter((b) => b.id !== id));
      toast({
        title: "Bookzione annullata",
        description: "Cancellation confirmation sent via WhatsApp.",
      });
    } catch (e) {
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Error",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  const reschedule = async (id: string) => {
    setBusyId(id);
    try {
      const booking = bookings.find((b) => b.id === id);
      if (!booking) return;
      const newDate = new Date(
        new Date(booking.date).getTime() + 24 * 60 * 60_000,
      );
      const r = await fetch(
        `/api/shops/${encodeURIComponent(shop.slug)}/bookings/${id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "reschedule", date: newDate.toISOString() }),
        },
      );
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Error");
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, date: j.booking.date, status: j.booking.status } : b)),
      );
      toast({
        title: "Bookzione riprogrammata",
        description: `New appointment: ${newDate.toLocaleString("en-US", { timeZone: "Europe/Rome" })}`,
      });
    } catch (e) {
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Error",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" style={{ color: "var(--brand-primary)" }} />
            Find your bookings
          </CardTitle>
          <CardDescription>
            Enter the phone number used at booking to view, reschedule, or cancel your appointments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="phone-search" className="sr-only">Phone</Label>
              <Input
                id="phone-search"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+39 333 1234567"
                onKeyDown={(e) => e.key === "Enter" && runSearch()}
              />
            </div>
            <Button onClick={runSearch} disabled={loading || !phone.trim()} className="gap-1.5">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Search
            </Button>
            <Button variant="ghost" onClick={onExit} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Home
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading && (
        <div className="space-y-2">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {!loading && searched && bookings.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <CalendarX2 className="h-10 w-10 mx-auto mb-2 text-muted-foreground/40" />
            <p className="text-sm font-medium">No bookings found</p>
            <p className="text-xs text-muted-foreground mt-1">
              Check the phone number. If the problem persists, contact the salon on WhatsApp.
            </p>
          </CardContent>
        </Card>
      )}

      {!loading && bookings.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {bookings.length} booking{bookings.length > 1 ? "i" : ""} found{bookings.length > 1 ? "e" : ""}
          </p>
          {bookings.map((b) => (
            <Card key={b.id} className="overflow-hidden">
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
                      style={{
                        background: "var(--brand-primary-soft)",
                        color: "var(--brand-primary)",
                      }}
                    >
                      <Scissors className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{b.serviceName}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 capitalize">
                          <CalendarClock className="h-3 w-3" />
                          {new Date(b.date).toLocaleString("en-US", {
                            weekday: "short",
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Europe/Rome",
                          })}
                        </span>
                        {b.operatorName && (
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" /> {b.operatorName}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {b.durationMinutes}min
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {b.customerPhone}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <Badge variant="secondary" className="capitalize">{b.status}</Badge>
                        <span className="text-sm font-semibold text-[var(--brand-primary)]">{b.priceFormatted}</span>
                        <span className="text-xs text-muted-foreground">
                          Code: {b.id.slice(-8).toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      disabled={busyId === b.id}
                      onClick={() => reschedule(b.id)}
                    >
                      {busyId === b.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CalendarClock className="h-3.5 w-3.5" />
                      )}
                      Reschedule
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-destructive hover:text-destructive border-destructive/30 hover:border-destructive/50"
                          disabled={busyId === b.id}
                        >
                          <CalendarX2 className="h-3.5 w-3.5" />
                          Cancel
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Cancelre la booking?</AlertDialogTitle>
                          <AlertDialogDescription>
                            The appointment for "{b.serviceName}" del{" "}
                            {new Date(b.date).toLocaleString("en-US", { timeZone: "Europe/Rome" })}{" "}
                            will be cancelled. The Google Calendar slot will be freed and you'll receive a WhatsApp confirmation.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => cancel(b.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Yes, cancel
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
