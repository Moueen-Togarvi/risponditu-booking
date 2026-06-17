"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle2,
  Clock,
  Scissors,
  Search,
  User,
  CalendarDays,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import type {
  ShopPublic,
  ServicePublic,
  OperatorPublic,
  TimeSlot,
  BookingPublic,
  WhatsappPreview,
  PreselectSlot,
} from "@/lib/types";
import { AvailabilityCalendar } from "./availability-calendar";
import { WhatsappPreviewCard } from "./whatsapp-preview";

type Step = "service" | "datetime" | "details" | "confirm";

interface BookingFlowProps {
  shop: ShopPublic;
  services: ServicePublic[];
  operators: OperatorPublic[];
  preselect?: PreselectSlot | null;
  onConsumePreselect?: () => void;
  onExit: () => void;
}

interface ServicesResponse {
  services: ServicePublic[];
  operators: OperatorPublic[];
  enableMultiService: boolean;
  showOperator: boolean;
}

/** Build a TimeSlot object from an ISO string (used by preselect). */
function isoToSlot(iso: string): TimeSlot {
  const d = new Date(iso);
  return {
    iso,
    label: `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`,
    available: true,
  };
}
function isoToDateStr(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}
function isoToDateLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}
function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

export function BookingFlow({
  shop,
  services: initialServices,
  operators: initialOperators,
  preselect,
  onConsumePreselect,
  onExit,
}: BookingFlowProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<Step>(() =>
    preselect ? "details" : "service",
  );
  const [services, setServices] = useState<ServicePublic[]>(initialServices);
  const [operators, setOperators] = useState<OperatorPublic[]>(initialOperators);

  const [selectedServices, setSelectedServices] = useState<string[]>(() =>
    preselect ? [preselect.serviceId] : [],
  );
  const [operatorId, setOperatorId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(() =>
    preselect ? isoToDateStr(preselect.slotIso) : null,
  );
  const [dateLabel, setDateLabel] = useState<string>(() =>
    preselect ? isoToDateLabel(preselect.slotIso) : "",
  );
  const [slot, setSlot] = useState<TimeSlot | null>(() =>
    preselect ? isoToSlot(preselect.slotIso) : null,
  );
  const [slots, setSlots] = useState<TimeSlot[] | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);

  // Consume the preselect once on mount so the parent can clear it.
  // (Calling a parent callback from an effect is fine — it's not the
  // component's own setState.)
  useEffect(() => {
    if (preselect && onConsumePreselect) onConsumePreselect();
  }, []);

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingPublic | null>(null);
  const [whatsapp, setWhatsapp] = useState<WhatsappPreview | null>(null);

  const primaryService =
    selectedServices.length > 0
      ? services.find((s) => s.id === selectedServices[0]) ?? null
      : null;

  // The calendar + slots are driven by the first selected service (the demo
  // flows a single service at a time; enableMultiService only toggles whether
  // the UI lets the user stack extras on top).
  const totalDuration = selectedServices.reduce(
    (sum, id) => sum + (services.find((s) => s.id === id)?.durationMinutes ?? 0),
    0,
  );
  const totalPrice = selectedServices.reduce(
    (sum, id) => sum + (services.find((s) => s.id === id)?.priceCents ?? 0),
    0,
  );

  // ---------- Fetch slots instantly when a date is picked ----------
  const fetchSlots = useCallback(
    async (dateISO: string) => {
      if (!primaryService) return;
      setSlotsLoading(true);
      setSlots(null);
      setSlot(null);
      try {
        const url =
          `/api/shops/${encodeURIComponent(shop.slug)}/slots` +
          `?date=${dateISO}&serviceId=${encodeURIComponent(primaryService.id)}` +
          (operatorId ? `&operatorId=${encodeURIComponent(operatorId)}` : "");
        const r = await fetch(url);
        if (!r.ok) throw new Error("Failed to load time slots");
        const j = (await r.json()) as { slots: TimeSlot[] };
        setSlots(j.slots);
      } catch (e) {
        toast({
          title: "Error",
          description: e instanceof Error ? e.message : "Unable to load time slots",
          variant: "destructive",
        });
        setSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    },
    [primaryService, shop.slug, operatorId, toast],
  );

  // Refresh the services/operators bundle (so flags stay in sync server-side)
  useEffect(() => {
    fetch(`/api/shops/${encodeURIComponent(shop.slug)}/services`)
      .then(async (r) => (r.ok ? r.json() : null))
      .then((j: ServicesResponse | null) => {
        if (j) {
          setServices(j.services);
          setOperators(j.operators);
        }
      })
      .catch(() => void 0);
  }, [shop.slug]);

  const toggleService = (id: string) => {
    setSelectedServices((prev) => {
      if (shop.enableMultiService) {
        return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      }
      return prev[0] === id ? [] : [id];
    });
  };

  const pickDate = (iso: string, label: string) => {
    setDate(iso);
    setDateLabel(label);
    setSlot(null);
    void fetchSlots(iso);
  };

  const submit = async () => {
    if (!primaryService || !slot || !customer.name || !customer.phone) return;
    setSubmitting(true);
    try {
      const r = await fetch(`/api/shops/${encodeURIComponent(shop.slug)}/bookings`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          serviceId: primaryService.id,
          operatorId: operatorId ?? undefined,
          customerName: customer.name,
          customerPhone: customer.phone,
          customerEmail: customer.email || undefined,
          date: slot.iso,
          notes: customer.notes || undefined,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Booking failed");
      setConfirmedBooking(j.booking);
      setWhatsapp(j.whatsappPreview);
      setStep("confirm");
      toast({
        title: "Booking confirmed!",
        description: `${shop.businessName} can't wait to see you. WhatsApp sent to ${j.booking.customerPhone}.`,
      });
    } catch (e) {
      toast({
        title: "Booking failed",
        description: e instanceof Error ? e.message : "Error",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Stepper current={step} />

      {step === "service" && (
        <ServiceStep
          shop={shop}
          services={services}
          operators={operators}
          selectedServices={selectedServices}
          operatorId={operatorId}
          onToggleService={toggleService}
          onOperator={setOperatorId}
          onContinue={() => setStep("datetime")}
          onExit={onExit}
          totalDuration={totalDuration}
          totalPrice={totalPrice}
        />
      )}

      {step === "datetime" && (
        <DateTimeStep
          shop={shop}
          primaryService={primaryService}
          date={date}
          dateLabel={dateLabel}
          slot={slot}
          slots={slots}
          slotsLoading={slotsLoading}
          onPickDate={pickDate}
          onPickSlot={setSlot}
          onBack={() => setStep("service")}
          onContinue={() => setStep("details")}
        />
      )}

      {step === "details" && (
        <DetailsStep
          shop={shop}
          primaryService={primaryService}
          date={dateLabel}
          slot={slot}
          operatorId={operatorId}
          operators={operators}
          customer={customer}
          onChange={setCustomer}
          onBack={() => setStep("datetime")}
          onSubmit={submit}
          submitting={submitting}
          totalDuration={totalDuration}
          totalPrice={totalPrice}
        />
      )}

      {step === "confirm" && confirmedBooking && whatsapp && (
        <ConfirmStep
          shop={shop}
          booking={confirmedBooking}
          whatsapp={whatsapp}
          onExit={onExit}
        />
      )}
    </div>
  );
}

// ===================================================================
// Stepper
// ===================================================================
function Stepper({ current }: { current: Step }) {
  const steps: { id: Step; label: string }[] = [
    { id: "service", label: "Service" },
    { id: "datetime", label: "Date & time" },
    { id: "details", label: "Your details" },
    { id: "confirm", label: "Confirm" },
  ];
  const idx = steps.findIndex((s) => s.id === current);
  return (
    <div className="flex items-center gap-2">
      {steps.map((s, i) => (
        <div key={s.id} className="flex items-center gap-2 flex-1">
          <div
            className={[
              "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              i < idx
                ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                : i === idx
                  ? "bg-[var(--brand-primary)] text-[var(--brand-primary-contrast)]"
                  : "bg-muted text-muted-foreground",
            ].join(" ")}
          >
            <span
              className={[
                "grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold",
                i < idx
                  ? "bg-[var(--brand-primary)] text-[var(--brand-primary-contrast)]"
                  : i === idx
                    ? "bg-white/25"
                    : "bg-background text-muted-foreground",
              ].join(" ")}
            >
              {i < idx ? "✓" : i + 1}
            </span>
            <span className="hidden sm:inline">{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div
              className={[
                "h-px flex-1",
                i < idx ? "bg-[var(--brand-primary)]" : "bg-border",
              ].join(" ")}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ===================================================================
// Step 1 — Services (+ operators if show_operator)
// ===================================================================
function ServiceStep(props: {
  shop: ShopPublic;
  services: ServicePublic[];
  operators: OperatorPublic[];
  selectedServices: string[];
  operatorId: string | null;
  onToggleService: (id: string) => void;
  onOperator: (id: string | null) => void;
  onContinue: () => void;
  onExit: () => void;
  totalDuration: number;
  totalPrice: number;
}) {
  const {
    shop,
    services,
    operators,
    selectedServices,
    operatorId,
    onToggleService,
    onOperator,
    onContinue,
    onExit,
    totalDuration,
    totalPrice,
  } = props;

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("Tutti");

  const categories = useMemo(() => {
    const cats = Array.from(
      new Set(services.map((s) => s.category ?? "Altri")),
    );
    return ["Tutti", ...cats];
  }, [services]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      const cat = s.category ?? "Altri";
      const catOk = activeCategory === "Tutti" || cat === activeCategory;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.description ?? "").toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [services, search, activeCategory]);

  const grouped = filtered.reduce<Record<string, ServicePublic[]>>(
    (acc, s) => {
      const k = s.category ?? "Altri";
      (acc[k] ??= []).push(s);
      return acc;
    },
    {},
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Scissors className="h-5 w-5" style={{ color: "var(--brand-primary)" }} />
          Choose a service
        </CardTitle>
        <CardDescription>
          {shop.enableMultiService
            ? "You can select multiple services to combine into one appointment."
            : "Select the service you'd like to book."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Search + category filter chips */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for a service…"
              className="pl-9"
            />
          </div>
          {categories.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const active = cat === activeCategory;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={[
                      "rounded-full px-3 py-1 text-xs font-medium border transition-all",
                      active
                        ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary-contrast)]"
                        : "border-border bg-background hover:bg-muted/50 text-muted-foreground",
                    ].join(" ")}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {Object.keys(grouped).length === 0 && (
          <div className="text-center py-10 text-sm text-muted-foreground">
            <Scissors className="h-8 w-8 mx-auto mb-2 opacity-40" />
            No services found for “{search}”.
          </div>
        )}

        {Object.entries(grouped).map(([cat, list]) => (
          <div key={cat}>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              {cat}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {list.map((s) => {
                const selected = selectedServices.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onToggleService(s.id)}
                    className={[
                      "text-left rounded-xl border p-3 transition-all",
                      selected
                        ? "border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] ring-1 ring-[var(--brand-ring)]"
                        : "hover:border-foreground/20 hover:bg-muted/40",
                    ].join(" ")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-sm">{s.name}</p>
                        {s.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                            {s.description}
                          </p>
                        )}
                      </div>
                      <div
                        className={[
                          "grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors",
                          selected
                            ? "bg-[var(--brand-primary)] border-[var(--brand-primary)] text-[var(--brand-primary-contrast)]"
                            : "border-border",
                        ].join(" ")}
                      >
                        {selected && <CheckCircle2 className="h-3.5 w-3.5" />}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-2 text-xs">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3 w-3" /> {formatDuration(s.durationMinutes)}
                      </span>
                      <span className="font-semibold text-[var(--brand-primary)]">
                        {s.priceFormatted}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {shop.showOperator && operators.length > 0 && (
          <>
            <Separator />
            <div>
              <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                <User className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                Preferred stylist
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => onOperator(null)}
                  className={[
                    "text-left rounded-xl border p-2.5 transition-all",
                    operatorId === null
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] ring-1 ring-[var(--brand-ring)]"
                      : "hover:border-foreground/20",
                  ].join(" ")}
                >
                  <p className="text-sm font-medium">No preference</p>
                  <p className="text-xs text-muted-foreground">First available stylist</p>
                </button>
                {operators.map((op) => {
                  const canServe = selectedServices.length === 0 ||
                    selectedServices.every((id) => op.serviceIds.includes(id));
                  return (
                    <button
                      key={op.id}
                      type="button"
                      disabled={!canServe}
                      onClick={() => onOperator(op.id)}
                      className={[
                        "text-left rounded-xl border p-2.5 transition-all flex items-center gap-2",
                        !canServe
                          ? "opacity-50 cursor-not-allowed border-border"
                          : operatorId === op.id
                            ? "border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] ring-1 ring-[var(--brand-ring)]"
                            : "hover:border-foreground/20",
                      ].join(" ")}
                    >
                      <div
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold"
                        style={{
                          background: "var(--brand-secondary)",
                          color: "var(--brand-primary)",
                        }}
                      >
                        {op.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{op.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{op.role}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Footer summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t">
          <div className="flex items-center gap-4 text-sm">
            {selectedServices.length > 0 ? (
              <>
                <span className="text-muted-foreground">
                  {selectedServices.length} servizio{selectedServices.length > 1 ? "i" : ""}
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" /> {formatDuration(totalDuration)}
                </span>
                <span className="font-semibold text-[var(--brand-primary)]">
                  {formatPrice(totalPrice)}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">Nessun servizio selezionato</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onExit}>Cancel</Button>
            <Button
              disabled={selectedServices.length === 0}
              onClick={onContinue}
              className="gap-1.5"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ===================================================================
// Step 2 — Date & time (async calendar + instant slots)
// ===================================================================
function DateTimeStep(props: {
  shop: ShopPublic;
  primaryService: ServicePublic | null;
  date: string | null;
  dateLabel: string;
  slot: TimeSlot | null;
  slots: TimeSlot[] | null;
  slotsLoading: boolean;
  onPickDate: (iso: string, label: string) => void;
  onPickSlot: (s: TimeSlot) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const {
    shop,
    primaryService,
    date,
    dateLabel,
    slot,
    slots,
    slotsLoading,
    onPickDate,
    onPickSlot,
    onBack,
    onContinue,
  } = props;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" style={{ color: "var(--brand-primary)" }} />
            Choose a day
          </CardTitle>
          <CardDescription>
            Fully booked days are disabled, but you can still browse other weeks and months freely.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AvailabilityCalendar
            shopSlug={shop.slug}
            serviceId={primaryService?.id ?? null}
            onPickDate={onPickDate}
            selectedDate={date}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" style={{ color: "var(--brand-primary)" }} />
            Available time slots
          </CardTitle>
          <CardDescription>
            {date ? (
              <>For <span className="font-medium capitalize">{dateLabel}</span></>
            ) : (
              <>Select a date to see available times</>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!date && (
            <div className="text-center py-12 text-sm text-muted-foreground">
              <CalendarDays className="h-10 w-10 mx-auto mb-2 opacity-30" />
              Nessuna data selezionata
            </div>
          )}
          {date && slotsLoading && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-10 rounded-lg" />
              ))}
            </div>
          )}
          {date && !slotsLoading && slots && slots.length === 0 && (
            <div className="text-center py-12 text-sm text-muted-foreground">
              <Clock className="h-10 w-10 mx-auto mb-2 opacity-30" />
              No time slots available for this day
            </div>
          )}
          {date && !slotsLoading && slots && slots.length > 0 && (
            <>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-72 overflow-y-auto pr-1">
                {slots.map((s) => (
                  <button
                    key={s.iso}
                    type="button"
                    disabled={!s.available}
                    onClick={() => s.available && onPickSlot(s)}
                    title={s.reason}
                    className={[
                      "h-10 rounded-lg text-sm font-medium border transition-all",
                      slot?.iso === s.iso
                        ? "bg-[var(--brand-primary)] text-[var(--brand-primary-contrast)] border-[var(--brand-primary)]"
                        : s.available
                          ? "hover:bg-[var(--brand-primary-soft)] hover:border-[var(--brand-ring)] hover:text-[var(--brand-primary)]"
                          : "opacity-40 cursor-not-allowed line-through bg-muted/40",
                    ].join(" ")}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {slots.filter((s) => s.available).length} of {slots.length} slots available
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <div className="lg:col-span-2 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button disabled={!slot} onClick={onContinue} className="gap-1.5">
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ===================================================================
// Step 3 — Customer details
// ===================================================================
function DetailsStep(props: {
  shop: ShopPublic;
  primaryService: ServicePublic | null;
  date: string;
  slot: TimeSlot | null;
  operatorId: string | null;
  operators: OperatorPublic[];
  customer: { name: string; phone: string; email: string; notes: string };
  onChange: (c: { name: string; phone: string; email: string; notes: string }) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  totalDuration: number;
  totalPrice: number;
}) {
  const {
    shop,
    primaryService,
    date,
    slot,
    operatorId,
    operators,
    customer,
    onChange,
    onBack,
    onSubmit,
    submitting,
    totalDuration,
    totalPrice,
  } = props;
  const operator = operators.find((o) => o.id === operatorId) ?? null;
  const canSubmit = customer.name.trim() && customer.phone.trim() && slot;

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" style={{ color: "var(--brand-primary)" }} />
            Your details
          </CardTitle>
          <CardDescription>
            We'll use these details to send you a WhatsApp confirmation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name *</Label>
              <Input
                id="name"
                value={customer.name}
                onChange={(e) => onChange({ ...customer, name: e.target.value })}
                placeholder="Jane Doe"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone (WhatsApp) *</Label>
              <Input
                id="phone"
                value={customer.phone}
                onChange={(e) => onChange({ ...customer, phone: e.target.value })}
                placeholder="+39 333 1234567"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email (optional)</Label>
            <Input
              id="email"
              type="email"
              value={customer.email}
              onChange={(e) => onChange({ ...customer, email: e.target.value })}
              placeholder="mario.rossi@example.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes for the salon (optional)</Label>
            <Textarea
              id="notes"
              value={customer.notes}
              onChange={(e) => onChange({ ...customer, notes: e.target.value })}
              placeholder="e.g. product allergies, special requests…"
              rows={3}
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t">
            <Button variant="ghost" onClick={onBack} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button
              disabled={!canSubmit || submitting}
              onClick={onSubmit}
              className="gap-1.5"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Confirming…
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Confirm booking
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2 bg-muted/30">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
            Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Row label="Salon" value={shop.businessName} />
          {primaryService && (
            <Row label="Service" value={primaryService.name} />
          )}
          {operator && <Row label="Stylist" value={operator.name} />}
          <Row label="Day" value={<span className="capitalize">{date}</span>} />
          {slot && <Row label="Time" value={slot.label} />}
          <Separator />
          <Row label="Total duration" value={formatDuration(totalDuration)} />
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Total</span>
            <span className="text-lg font-bold text-[var(--brand-primary)]">
              {formatPrice(totalPrice)}
            </span>
          </div>
          <div className="rounded-lg bg-[var(--brand-primary-soft)] p-3 text-xs text-[var(--brand-primary)] flex gap-2">
            <MessageCircle />
            <span>
              You'll receive an interactive WhatsApp message with
              <strong> Reschedule</strong> and <strong>Cancel</strong>.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MessageCircle() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0 mt-0.5">
      <path
        d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ===================================================================
// Step 4 — Confirmation + WhatsApp preview
// ===================================================================
function ConfirmStep(props: {
  shop: ShopPublic;
  booking: BookingPublic;
  whatsapp: WhatsappPreview;
  onExit: () => void;
}) {
  const { shop, booking, whatsapp, onExit } = props;
  // Pre-compute confetti pieces (deterministic layout, no Math.random at render
  // to avoid hydration concerns — though this is a client-only view).
  const confetti = useMemo(() => {
    const colors = ["#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#8b5cf6", "#ef4444"];
    return Array.from({ length: 24 }).map((_, i) => {
      const angle = (i / 24) * Math.PI * 2;
      const dist = 120 + (i % 4) * 30;
      return {
        dx: `${Math.cos(angle) * dist}px`,
        dy: `${Math.sin(angle) * dist + 80}px`,
        rot: `${(i * 47) % 360}deg`,
        color: colors[i % colors.length],
        delay: `${(i % 6) * 60}ms`,
      };
    });
  }, []);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="border-[var(--brand-ring)] relative overflow-hidden">
        {/* Confetti burst */}
        <div className="confetti-burst" aria-hidden="true">
          {confetti.map((c, i) => (
            <span
              key={i}
              style={
                {
                  background: c.color,
                  animationDelay: c.delay,
                  "--dx": c.dx,
                  "--dy": c.dy,
                  "--rot": c.rot,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
        <CardContent className="pt-6 text-center relative">
          <div
            className="mx-auto grid h-16 w-16 place-items-center rounded-full mb-3 animate-pop-in"
            style={{
              background: "var(--brand-primary-soft)",
              color: "var(--brand-primary)",
            }}
          >
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="text-2xl font-bold">Booking confirmed!</h2>
          <p className="text-muted-foreground mt-1">
            We've sent the details via WhatsApp to{" "}
            <span className="font-medium text-foreground">{booking.customerPhone}</span>
          </p>

          <div className="mt-5 text-left rounded-xl border bg-muted/30 p-4 space-y-2 text-sm">
            <Row label="Booking code" value={<code className="font-mono text-xs">{booking.id.slice(-8).toUpperCase()}</code>} />
            <Row label="Service" value={booking.serviceName} />
            {booking.operatorName && <Row label="Stylist" value={booking.operatorName} />}
            <Row
              label="When"
              value={
                <span className="capitalize">
                  {new Date(booking.date).toLocaleString("en-US", {
                    weekday: "long",
                    day: "2-digit",
                    month: "long",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Europe/Rome",
                  })}
                </span>
              }
            />
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total</span>
              <span className="font-bold text-[var(--brand-primary)]">{booking.priceFormatted}</span>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 justify-center text-xs">
            <Badge variant="outline" className="gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              B2B owner alert sent
            </Badge>
            <Badge variant="outline" className="gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Interactive WhatsApp sent
            </Badge>
            <Badge variant="outline" className="gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Google Calendar slot blocked
            </Badge>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={onExit}>
              Back to home
            </Button>
            <Button asChild className="flex-1 gap-1.5">
              <a
                href={`https://wa.me/${shop.whatsappPhone.replace(/[^\d]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle /> Message the salon
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <WhatsappPreviewCard
        preview={whatsapp}
        shopName={shop.businessName}
        shopColor={shop.primaryColor}
      />
    </div>
  );
}

// ===================================================================
// Shared bits
// ===================================================================
function Row({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}

function formatDuration(min: number): string {
  if (min === 0) return "—";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}
