import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, CheckCircle, XCircle, Mail } from "lucide-react";
import {
  CUSTOMER_SUPPORT_PHONE_DIAL,
  CUSTOMER_SUPPORT_PHONE_DISPLAY,
  CUSTOMER_SUPPORT_PHONE_TEL,
  PHOENIX_YARD_ADDRESS,
} from "@/config/contact";
import { usePhoneNumberLock } from "@/hooks/usePhoneNumberLock";

type UnsubscribeState = "loading" | "entry" | "confirm" | "processing" | "success" | "error";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readEmailParam() {
  const params = new URLSearchParams(window.location.search);
  return String(params.get("email") || "").trim();
}

const Unsubscribe = () => {
  const [state, setState] = useState<UnsubscribeState>("loading");
  const [email, setEmail] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  usePhoneNumberLock({ selector: "[data-phone-number]" });

  useEffect(() => {
    const emailParam = readEmailParam();
    if (emailParam && EMAIL_PATTERN.test(emailParam)) {
      setEmail(emailParam);
      setState("confirm");
      return;
    }
    setState("entry");
  }, []);

  const handleUnsubscribe = async () => {
    const normalized = email.trim();
    if (!EMAIL_PATTERN.test(normalized)) {
      setState("error");
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setState("processing");

    try {
      const response = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalized, reason }),
      });

      if (response.ok) {
        setState("success");
        return;
      }

      setState("error");
      setErrorMessage(
        response.status === 400
          ? "Please enter a valid email address."
          : "We could not complete your unsubscribe request. Please try again.",
      );
    } catch {
      setState("error");
      setErrorMessage("We could not complete your unsubscribe request. Please try again.");
    }
  };

  return (
    <section className="min-h-screen bg-gradient-to-b from-primary to-primary-light flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-xl">
        <div className="bg-primary text-white p-6 text-center rounded-t-lg">
          <h1 className="text-lg font-semibold tracking-wide text-accent">SOIL SEED & WATER</h1>
          <p className="text-sm text-white/80 mt-1">Organic Soil Wholesale</p>
          <p className="text-xs text-white/70 mt-1">Email preferences for both brands</p>
        </div>

        <CardContent className="p-6">
          {state === "loading" && (
            <div className="text-center py-8">
              <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading...</p>
            </div>
          )}

          {state === "entry" && (
            <div className="text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="h-8 w-8 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-semibold text-primary mb-2">Unsubscribe from Emails</h2>
              <p className="text-muted-foreground mb-4">
                Enter the email address you want removed from Soil Seed & Water and Organic Soil Wholesale marketing emails.
              </p>
              <form
                className="space-y-4"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!EMAIL_PATTERN.test(email.trim())) {
                    setErrorMessage("Please enter a valid email address.");
                    return;
                  }
                  setErrorMessage("");
                  setState("confirm");
                }}
              >
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] text-base"
                  aria-label="Email address"
                />
                {errorMessage && <p className="text-sm text-red-600">{errorMessage}</p>}
                <Button type="submit" className="w-full min-h-[44px] bg-primary hover:bg-primary-light">
                  Continue
                </Button>
              </form>
            </div>
          )}

          {state === "confirm" && (
            <div className="text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="h-8 w-8 text-muted-foreground" />
              </div>

              <h2 className="text-xl font-semibold text-primary mb-2">Unsubscribe from Emails</h2>
              <p className="text-muted-foreground mb-4">
                Confirm to stop marketing emails from Soil Seed & Water and Organic Soil Wholesale.
              </p>

              <div className="bg-muted px-4 py-3 rounded-lg mb-6 font-mono text-sm break-all">
                {email}
              </div>

              <div className="space-y-4">
                <Button
                  onClick={handleUnsubscribe}
                  className="w-full min-h-[44px] bg-primary hover:bg-primary-light"
                >
                  Yes, Unsubscribe Me
                </Button>

                <Button
                  variant="outline"
                  className="w-full min-h-[44px]"
                  onClick={() => window.location.href = "https://www.organicsoilwholesale.com"}
                >
                  No, Keep Me Subscribed
                </Button>
              </div>

              <div className="mt-6 pt-4 border-t">
                <label className="block text-sm text-muted-foreground mb-2 text-left">
                  Optional: Let us know why you're leaving
                </label>
                <Textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Your feedback helps us improve..."
                  className="resize-none min-h-[44px]"
                  rows={3}
                />
              </div>
            </div>
          )}

          {state === "processing" && (
            <div className="text-center py-8">
              <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Processing your request...</p>
            </div>
          )}

          {state === "success" && (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>

              <h2 className="text-xl font-semibold text-primary mb-2">You've Been Unsubscribed</h2>
              <p className="text-muted-foreground mb-6">
                You will no longer receive marketing emails from Soil Seed & Water or Organic Soil Wholesale.
                <br /><br />
                If this was a mistake, you can contact us to review the request.
              </p>

              <Button
                className="w-full min-h-[44px] bg-primary hover:bg-primary-light"
                onClick={() => window.location.href = "https://www.organicsoilwholesale.com"}
              >
                Return to Website
              </Button>
            </div>
          )}

          {state === "error" && (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="h-8 w-8 text-red-600" />
              </div>

              <h2 className="text-xl font-semibold text-primary mb-2">Something Went Wrong</h2>
              <p className="text-muted-foreground mb-6">
                {errorMessage || "We could not complete your unsubscribe request. Please try again."}
              </p>

              <Button
                variant="outline"
                className="w-full min-h-[44px]"
                onClick={() => {
                  setErrorMessage("");
                  setState(email ? "confirm" : "entry");
                }}
              >
                Try Again
              </Button>
            </div>
          )}
        </CardContent>

        <div className="bg-muted px-6 py-4 text-center border-t rounded-b-lg">
          <p className="text-sm text-muted-foreground">
            Soil Seed & Water · Organic Soil Wholesale
            <br />
            {PHOENIX_YARD_ADDRESS}
            <br />
            <a
              href={CUSTOMER_SUPPORT_PHONE_TEL}
              aria-label={`Call ${CUSTOMER_SUPPORT_PHONE_DISPLAY}`}
              data-official-support-phone="true"
              data-phone-number={CUSTOMER_SUPPORT_PHONE_DIAL}
              data-callrail-ignore="true"
              data-calltrk-noswap="true"
              data-dynamic-number-ignore="true"
              data-call-tracking-ignore="true"
              className="no-call-tracking inline-flex min-h-[44px] items-center justify-center text-primary hover:underline"
            >
              <span data-official-support-phone-text="true">{CUSTOMER_SUPPORT_PHONE_DISPLAY}</span>
            </a>
          </p>
        </div>
      </Card>
    </section>
  );
};

export default Unsubscribe;
