"use client";

import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "";

export function OwnerLogin({
  onSignedIn,
  onExit,
}: {
  onSignedIn: () => void;
  onExit: () => void;
}) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    return signIn(password);
  };

  const signInAsDemo = () => {
    setPassword(DEMO_PASSWORD);
    return signIn(DEMO_PASSWORD);
  };

  const signIn = async (password: string) => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/owner/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (r.ok) return onSignedIn();
      const j = await r.json().catch(() => ({}));
      setError(j.error ?? "Sign-in failed");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="h-4 w-4" /> Owner sign-in
        </CardTitle>
        <CardDescription>Bookings and customer details are only for the salon owner.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="owner-password">Password</Label>
            <Input
              id="owner-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || !password} className="flex-1 gap-1.5">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
            </Button>
            <Button type="button" variant="ghost" onClick={onExit}>
              Back
            </Button>
          </div>
          {DEMO_PASSWORD && (
            <div className="space-y-2 border-t pt-4">
              <p className="text-center text-sm text-muted-foreground">Or use the demo account</p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={signInAsDemo}
              >
                As Salon Owner
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
