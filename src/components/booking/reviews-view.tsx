"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StarRating } from "./star-rating";
import { ReviewCard } from "./reviews-widget";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, MessageSquarePlus, Quote, Send, TrendingUp } from "lucide-react";
import type { ShopPublic, ReviewSummary } from "@/lib/types";

interface ReviewsViewProps {
  shop: ShopPublic;
  services: { id: string; name: string }[];
  onExit: () => void;
}

export function ReviewsView({ shop, services, onExit }: ReviewsViewProps) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    rating: 0,
    comment: "",
    serviceId: "",
  });
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/shops/${encodeURIComponent(shop.slug)}/reviews`);
      if (!r.ok) throw new Error("Error");
      setSummary((await r.json()) as ReviewSummary);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [shop.slug]);

  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    void loadRef.current().catch(() => void 0);
  }, [shop.slug]);

  const submit = async () => {
    if (!form.customerName.trim() || !form.customerPhone.trim() || form.rating === 0) {
      toast({
        title: "Required fields",
        description: "Please enter your name, phone, and a rating.",
        variant: "destructive",
      });
      return;
    }
    setSubmitting(true);
    try {
      const r = await fetch(`/api/shops/${encodeURIComponent(shop.slug)}/reviews`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          rating: form.rating,
          comment: form.comment || undefined,
          serviceId: form.serviceId || undefined,
        }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error ?? "Error");
      }
      toast({
        title: "Thanks for your review!",
        description: "Your feedback helps other customers choose the right salon.",
      });
      setForm({ customerName: "", customerPhone: "", rating: 0, comment: "", serviceId: "" });
      setShowForm(false);
      await load();
    } catch (e) {
      toast({
        title: "Submission failed",
        description: e instanceof Error ? e.message : "Error",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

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
              <Quote className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-bold">Reviews</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Customer experiences at {shop.businessName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setShowForm((s) => !s)}
            className="gap-1.5"
            style={{
              background: "var(--brand-primary)",
              color: "var(--brand-primary-contrast)",
            }}
          >
            <MessageSquarePlus className="h-4 w-4" />
            {showForm ? "Chiudi" : "Leave a review"}
          </Button>
          <Button variant="ghost" size="sm" onClick={onExit} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Home
          </Button>
        </div>
      </div>

      {/* Aggregate summary card */}
      {loading && <Skeleton className="h-40 w-full rounded-xl" />}
      {!loading && summary && (
        <Card>
          <CardContent className="p-5">
            <div className="grid sm:grid-cols-[auto_1fr] gap-6 items-center">
              <div className="text-center">
                <p
                  className="text-5xl font-bold tabular-nums"
                  style={{ color: "var(--brand-primary)" }}
                >
                  {summary.average.toFixed(1)}
                </p>
                <StarRating value={summary.average} size={18} className="mt-1" />
                <p className="text-xs text-muted-foreground mt-1">
                  su 5 · {summary.count} reviews
                </p>
              </div>
              <div className="space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const c = summary.distribution[star as 5 | 4 | 3 | 2 | 1] ?? 0;
                  const pct = summary.count > 0 ? (c / summary.count) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-sm">
                      <span className="w-6 text-muted-foreground tabular-nums">{star}★</span>
                      <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-muted-foreground tabular-nums">
                        {c}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Submit form (collapsible) */}
      {showForm && (
        <Card className="border-[var(--brand-ring)]/40">
          <CardHeader>
            <CardTitle className="text-base">Share your experience</CardTitle>
            <CardDescription>
              Your review will be public. Please keep it respectful.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rv-name">Name *</Label>
                <Input
                  id="rv-name"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="Il tuo nome"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rv-phone">Phone *</Label>
                <Input
                  id="rv-phone"
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  placeholder="+39 333 1234567"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Rating *</Label>
                <div className="flex items-center gap-2 h-9">
                  <StarRating
                    value={form.rating}
                    size={28}
                    interactive
                    onChange={(n) => setForm({ ...form, rating: n })}
                  />
                  <span className="text-sm text-muted-foreground">
                    {form.rating > 0 ? `${form.rating}/5` : "Tap the stars"}
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rv-service">Service (optional)</Label>
                <select
                  id="rv-service"
                  value={form.serviceId}
                  onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">— General —</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rv-comment">Comment (optional)</Label>
              <Textarea
                id="rv-comment"
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
                placeholder="Share your experience…"
                rows={3}
                maxLength={500}
              />
              <p className="text-[11px] text-muted-foreground text-right">
                {form.comment.length}/500
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button onClick={submit} disabled={submitting} className="gap-1.5">
                <Send className="h-4 w-4" />
                {submitting ? "Submitting…" : "Publish review"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* All reviews */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
            Tutte le reviews
          </CardTitle>
          <CardDescription>
            {summary?.count ?? 0} reviews per {shop.businessName}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          )}
          {!loading && summary && summary.recent.length === 0 && (
            <div className="text-center py-10 text-sm text-muted-foreground">
              <MessageSquarePlus className="h-10 w-10 mx-auto mb-2 opacity-40" />
              No reviews yet. Be the first!
            </div>
          )}
          {!loading && summary && summary.recent.length > 0 && (
            <ScrollArea className="max-h-[600px]">
              <div className="space-y-2 pr-2">
                {summary.recent.map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
