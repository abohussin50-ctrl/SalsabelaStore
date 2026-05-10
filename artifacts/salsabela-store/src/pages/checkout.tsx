import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useGetCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import { ShoppingBag, ArrowLeft, ShieldCheck, Loader2, CreditCard, Download } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function Checkout() {
  const { sessionId } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
  });

  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } },
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId || !cart?.items.length) return;

    setLoading(true);
    try {
      const res = await fetch("/api/paymob/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          customerName: form.customerName,
          customerEmail: form.customerEmail,
          customerPhone: form.customerPhone || undefined,
          shippingAddress: "Digital Delivery",
          city: "N/A",
          country: "N/A",
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg = (err as any)?.error || t("checkout.failedDesc");
        toast({ title: t("checkout.failed"), description: msg, variant: "destructive" });
        setLoading(false);
        return;
      }

      const { url } = await res.json();
      queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
      window.location.href = url;
    } catch {
      toast({ title: t("checkout.failed"), description: t("checkout.failedDesc"), variant: "destructive" });
      setLoading(false);
    }
  };

  if (!cart || cart.items.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-serif font-bold mb-2">{t("checkout.emptyCart")}</h2>
          <Button asChild size="lg" className="rounded-full px-8">
            <Link href="/books">{t("cart.browseBooks")}</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/cart")}
          className="mb-6 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 me-2" />
          {t("checkout.backToCart")}
        </Button>

        <h1 className="text-3xl font-serif font-bold mb-8">{t("checkout.title")}</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
            {/* Contact info */}
            <div className="p-6 bg-card border rounded-xl shadow-sm">
              <h2 className="text-xl font-serif font-bold mb-5">{t("checkout.contactInfo")}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="name">{t("checkout.fullName")} *</Label>
                  <Input
                    id="name" required
                    value={form.customerName}
                    onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))}
                    placeholder={t("checkout.fullNamePh")}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="email">{t("checkout.email")} *</Label>
                  <Input
                    id="email" type="email" required
                    value={form.customerEmail}
                    onChange={e => setForm(f => ({ ...f, customerEmail: e.target.value }))}
                    placeholder={t("checkout.emailPh")}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">{t("checkout.phone")}</Label>
                  <Input
                    id="phone" type="tel"
                    value={form.customerPhone}
                    onChange={e => setForm(f => ({ ...f, customerPhone: e.target.value }))}
                    placeholder={t("checkout.phonePh")}
                    className="mt-1.5"
                  />
                </div>
              </div>
            </div>

            {/* Digital delivery notice */}
            <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/20 rounded-xl text-sm">
              <Download className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">{t("bookDetail.digitalBook")}</p>
                <p className="text-muted-foreground mt-0.5">{t("bookDetail.downloadAfterPurchase")}</p>
              </div>
            </div>

            {/* Paymob note */}
            <div className="flex items-center gap-3 p-4 bg-muted/40 border rounded-xl text-sm text-muted-foreground">
              <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
              <span>{t("checkout.paymobSecure")}</span>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full rounded-full text-base font-semibold"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 me-2 animate-spin" />
                  {t("checkout.redirectingToPaymob")}
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 me-2" />
                  {t("checkout.payWithPaymob", { amount: cart.subtotal.toFixed(2) })}
                </>
              )}
            </Button>
          </form>

          {/* Order Summary */}
          <div>
            <div className="p-6 bg-card border rounded-xl shadow-sm sticky top-24">
              <h2 className="text-xl font-serif font-bold mb-5">{t("checkout.orderSummary")}</h2>
              <div className="space-y-3 mb-4">
                {cart.items.map(item => (
                  <div key={item.id} className="flex gap-3 items-center">
                    <img
                      src={item.book.coverImage}
                      alt={item.book.title}
                      className="w-10 h-14 object-cover rounded shadow"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-1">{item.book.title}</p>
                      <p className="text-xs text-muted-foreground">{t("checkout.qtyShort")}: {item.quantity}</p>
                    </div>
                    <span className="text-sm font-semibold">${(item.book.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between font-bold text-lg">
                <span>{t("checkout.total")}</span>
                <span>${cart.subtotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
