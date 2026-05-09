import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Link, useSearch } from "wouter";
import { useEffect, useState } from "react";
import { CheckCircle, Loader2, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

type State = "loading" | "success" | "timeout" | "error";

export default function CheckoutSuccess() {
  const { t } = useTranslation();
  const search = useSearch();
  const params = new URLSearchParams(search);

  // Paymob redirects back with ?success=true&order=<paymob_order_id>&merchant_order_id=<our_order_id>
  const paymobSuccess = params.get("success");
  const merchantOrderId = params.get("merchant_order_id") || params.get("order_id");

  const [state, setState] = useState<State>("loading");
  const [orderId, setOrderId] = useState<number | null>(merchantOrderId ? parseInt(merchantOrderId) : null);

  useEffect(() => {
    // If Paymob marked it as failed directly
    if (paymobSuccess === "false") {
      setState("error");
      return;
    }

    // If we have our local order ID, poll for its status
    const localOrderId = merchantOrderId ? parseInt(merchantOrderId) : null;
    if (!localOrderId) {
      setState("error");
      return;
    }

    setOrderId(localOrderId);

    let attempts = 0;
    const MAX = 15;
    const INTERVAL = 2000;

    const poll = async () => {
      try {
        const res = await fetch(`/api/paymob/order/${localOrderId}`);
        if (res.ok) {
          const data = await res.json();
          const status = data.status as string;
          if (["paid", "confirmed", "shipped", "delivered"].includes(status)) {
            setState("success");
            return;
          }
          if (status === "cancelled") {
            setState("error");
            return;
          }
        }

        if (attempts < MAX) {
          attempts++;
          setTimeout(poll, INTERVAL);
        } else {
          // Show success anyway if Paymob redirected with success=true
          setState(paymobSuccess === "true" ? "success" : "timeout");
        }
      } catch {
        if (attempts < MAX) {
          attempts++;
          setTimeout(poll, INTERVAL);
        } else {
          setState(paymobSuccess === "true" ? "success" : "error");
        }
      }
    };

    poll();
  }, []);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-24 text-center max-w-md">
        {state === "loading" && (
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-12">
            <Loader2 className="h-16 w-16 text-primary mx-auto mb-4 animate-spin" />
            <h2 className="text-2xl font-serif font-bold mb-2">
              {t("checkout.confirmingPayment", "Confirming payment…")}
            </h2>
            <p className="text-muted-foreground">
              {t("checkout.pleaseWait", "Please wait a moment while we confirm your order.")}
            </p>
          </div>
        )}

        {(state === "success" || state === "timeout") && (
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-12">
            <CheckCircle className="h-20 w-20 text-primary mx-auto mb-4" />
            <h2 className="text-3xl font-serif font-bold mb-2">{t("checkout.success")}</h2>
            <p className="text-muted-foreground mb-2">{t("checkout.successDesc")}</p>
            {orderId && (
              <p className="text-sm font-medium mb-8">
                {t("checkout.orderNumberShort", { id: orderId })}
              </p>
            )}
            <div className="flex flex-col gap-3">
              {orderId && (
                <Button asChild size="lg" className="rounded-full">
                  <Link href={`/orders/${orderId}`}>{t("checkout.trackOrder")}</Link>
                </Button>
              )}
              <Button variant="outline" asChild size="lg" className="rounded-full">
                <Link href="/orders">{t("nav.orders")}</Link>
              </Button>
              <Button variant="ghost" asChild size="lg" className="rounded-full">
                <Link href="/books">{t("checkout.continueShopping")}</Link>
              </Button>
            </div>
          </div>
        )}

        {state === "error" && (
          <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-12">
            <XCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
            <h2 className="text-2xl font-serif font-bold mb-2">
              {t("checkout.paymentError", "Payment failed or was cancelled")}
            </h2>
            <p className="text-muted-foreground mb-8">
              {t("checkout.paymentErrorDesc", "Your payment was not completed. No charges were made.")}
            </p>
            <div className="flex flex-col gap-3">
              <Button asChild size="lg" className="rounded-full">
                <Link href="/checkout">{t("checkout.tryAgain", "Try Again")}</Link>
              </Button>
              <Button variant="outline" asChild size="lg" className="rounded-full">
                <Link href="/orders">{t("nav.orders")}</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
