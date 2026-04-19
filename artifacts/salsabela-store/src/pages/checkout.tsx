import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useGetCart, getGetCartQueryKey, useCreateOrder, getListOrdersQueryKey, ApiError } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import { CheckCircle, ShoppingBag, ArrowLeft, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function Checkout() {
  const { sessionId } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [orderId, setOrderId] = useState<number | null>(null);
  const { t } = useTranslation();

  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    shippingAddress: "",
    city: "",
    country: "",
  });

  const { data: cart } = useGetCart({ sessionId }, { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } });

  const createOrderMutation = useCreateOrder({
    mutation: {
      onSuccess: (order) => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        setOrderId(order.id);
      },
      onError: (err: unknown) => {
        let desc = t("checkout.failedDesc");
        if (err instanceof ApiError) {
          const data = err.data as any;
          const msg = String(data?.error || "");
          if (msg.startsWith("OUT_OF_STOCK")) desc = t("checkout.outOfStockError");
        }
        toast({ title: t("checkout.failed"), description: desc, variant: "destructive" });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createOrderMutation.mutate({ data: { ...form, sessionId, customerPhone: form.customerPhone || undefined } });
  };

  if (orderId) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-12">
            <CheckCircle className="h-20 w-20 text-primary mx-auto mb-4" />
            <h2 className="text-3xl font-serif font-bold mb-2">{t("checkout.success")}</h2>
            <p className="text-muted-foreground mb-2">{t("checkout.successDesc")}</p>
            <p className="text-sm font-medium mb-8">{t("checkout.orderNumberShort", { id: orderId })}</p>
            <div className="flex flex-col gap-3">
              <Button asChild size="lg" className="rounded-full">
                <Link href={`/orders/${orderId}`}>{t("checkout.trackOrder")}</Link>
              </Button>
              <Button variant="outline" asChild size="lg" className="rounded-full">
                <Link href="/books">{t("checkout.continueShopping")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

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
        <Button variant="ghost" size="sm" onClick={() => setLocation("/cart")} className="mb-6 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4 me-2" />
          {t("checkout.backToCart")}
        </Button>

        <h1 className="text-3xl font-serif font-bold mb-8">{t("checkout.title")}</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
            <div className="p-6 bg-card border rounded-xl shadow-sm">
              <h2 className="text-xl font-serif font-bold mb-5">{t("checkout.contactInfo")}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="name">{t("checkout.fullName")} *</Label>
                  <Input id="name" required value={form.customerName} onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))} placeholder={t("checkout.fullNamePh")} className="mt-1.5" />
                </div>
                <div>
                  <Label htmlFor="email">{t("checkout.email")} *</Label>
                  <Input id="email" type="email" required value={form.customerEmail} onChange={e => setForm(f => ({ ...f, customerEmail: e.target.value }))} placeholder={t("checkout.emailPh")} className="mt-1.5" />
                </div>
                <div>
                  <Label htmlFor="phone">{t("checkout.phone")}</Label>
                  <Input id="phone" type="tel" value={form.customerPhone} onChange={e => setForm(f => ({ ...f, customerPhone: e.target.value }))} placeholder={t("checkout.phonePh")} className="mt-1.5" />
                </div>
              </div>
            </div>

            <div className="p-6 bg-card border rounded-xl shadow-sm">
              <h2 className="text-xl font-serif font-bold mb-5">{t("checkout.shippingTitle")}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="address">{t("checkout.address")} *</Label>
                  <Input id="address" required value={form.shippingAddress} onChange={e => setForm(f => ({ ...f, shippingAddress: e.target.value }))} placeholder={t("checkout.addressPh")} className="mt-1.5" />
                </div>
                <div>
                  <Label htmlFor="city">{t("checkout.city")} *</Label>
                  <Input id="city" required value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder={t("checkout.cityPh")} className="mt-1.5" />
                </div>
                <div>
                  <Label htmlFor="country">{t("checkout.country")} *</Label>
                  <Input id="country" required value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} placeholder={t("checkout.countryPh")} className="mt-1.5" />
                </div>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full rounded-full text-base font-semibold" disabled={createOrderMutation.isPending}>
              {createOrderMutation.isPending
                ? t("checkout.placing")
                : t("checkout.placeOrderWith", { amount: cart.subtotal.toFixed(2) })}
            </Button>
          </form>

          <div>
            <div className="p-6 bg-card border rounded-xl shadow-sm sticky top-24">
              <h2 className="text-xl font-serif font-bold mb-5">{t("checkout.orderSummary")}</h2>
              <div className="space-y-3 mb-4">
                {cart.items.map(item => (
                  <div key={item.id} className="flex gap-3 items-center">
                    <img src={item.book.coverImage} alt={item.book.title} className="w-10 h-14 object-cover rounded shadow" />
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
              <div className="mt-5 flex items-start gap-2 text-xs text-muted-foreground bg-muted/40 rounded-md p-3">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>{t("cart.shippingNote")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
