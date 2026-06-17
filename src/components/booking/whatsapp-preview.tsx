"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCheck, Phone } from "lucide-react";
import type { WhatsappPreview } from "@/lib/types";

interface WhatsappPreviewCardProps {
  preview: WhatsappPreview;
  shopName: string;
  shopColor: string;
}

/**
 * Faithful preview of the Meta Cloud API interactive message that would be
 * sent to the customer right after booking. Shows the body + the two
 * quick-reply buttons (Reschedule / Cancel) that drive the webhook.
 */
export function WhatsappPreviewCard({
  preview,
  shopName,
  shopColor,
}: WhatsappPreviewCardProps) {
  return (
    <Card className="overflow-hidden border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-900">
      <CardContent className="p-0">
        {/* WhatsApp-style chat header */}
        <div
          className="flex items-center gap-3 px-4 py-3"
          style={{ background: "#075e54", color: "white" }}
        >
          <div
            className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold"
            style={{ background: `#${shopColor}` }}
          >
            {shopName.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">{shopName}</p>
            <p className="text-[11px] text-white/70 flex items-center gap-1">
              <Phone className="h-3 w-3" /> {preview.to}
            </p>
          </div>
          <Badge
            variant="secondary"
            className="border-0 bg-white/15 text-white hover:bg-white/20"
          >
            WhatsApp
          </Badge>
        </div>

        {/* Chat bubble */}
        <div className="p-4 space-y-2 bg-[#e5ddd5] dark:bg-stone-900/60">
          <div className="max-w-[85%] rounded-lg rounded-tr-none bg-white dark:bg-stone-800 px-3 py-2 shadow-sm text-sm relative">
            <pre className="whitespace-pre-wrap font-sans text-stone-800 dark:text-stone-100 leading-relaxed">
              {preview.body}
            </pre>
            <div className="flex items-center justify-end gap-1 mt-1">
              <span className="text-[10px] text-stone-400">
                {new Date().toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <CheckCheck className="h-3.5 w-3.5 text-sky-500" />
            </div>
            {/* bubble tail */}
            <span className="absolute -top-1 right-0 h-3 w-3 bg-white dark:bg-stone-800 clip-[polygon(0_100%,100%_0,100%_100%)]" />
          </div>

          {/* Quick-reply buttons */}
          <div className="flex flex-col gap-1.5 max-w-[85%]">
            {preview.buttons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                className="text-sm font-medium rounded-lg bg-white dark:bg-stone-800 px-3 py-2 text-center shadow-sm border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
              >
                {btn.title}
              </button>
            ))}
          </div>
        </div>

        {/* Footer explanation */}
        <div className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 border-t border-emerald-100 dark:border-emerald-900">
          <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-snug">
            <span className="font-semibold">Meta Cloud API interactive flow:</span>{" "}
            the customer receives this message automatically. The buttons
            trigger the webhook <code className="font-mono">/api/webhooks/whatsapp</code>{" "}
            which updates PostgreSQL + frees the Google Calendar slot.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
