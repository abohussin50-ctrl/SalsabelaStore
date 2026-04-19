import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useGetCart, getGetCartQueryKey, useUpdateCartItem, useRemoveFromCart } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { ShoppingCart, Trash2, Minus, Plus, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function Cart() {
  const { sessionId } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { t } = useTranslation();

  const { data: cart, isLoading } = useGetCart({ sessionId }, { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } });

  const updateCartMutation = useUpdateCartItem({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) }),
    },
  });

  const removeCartMutation = useRemoveFromCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
        toast({ title: t("cart.removed") });
      },
    },
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <h1 className="text-3xl font-serif font-bold mb-8">{t("cart.title")}</h1>
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        </div>
      </Layout>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <div className="bg-muted/30 rounded-2xl p-12 mb-8">
            <ShoppingCart className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-serif font-bold mb-2">{t("cart.empty")}</h2>
            <p className="text-muted-foreground mb-6">{t("cart.emptyDesc")}</p>
            <Button asChild size="lg" className="rounded-full px-8">
              <Link href="/books">{t("cart.browseBooks")}</Link>
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <h1 className="text-3xl font-serif font-bold mb-8">
          {t("cart.title")}{" "}
          <span className="text-muted-foreground font-normal text-xl">
            {t("cart.itemsCount", { count: cart.itemCount })}
          </span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cart.items.map((item) => (
              <div key={item.id} className="flex gap-5 p-5 bg-card border rounded-xl shadow-sm">
                <Link href={`/books/${item.bookId}`} className="shrink-0">
                  <img src={item.book.coverImage} alt={item.book.title} className="w-20 h-28 object-cover rounded-lg shadow" />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <div>
                      <Link href={`/books/${item.bookId}`}>
                        <h3 className="font-serif font-bold text-lg leading-tight hover:text-primary transition-colors line-clamp-1">{item.book.title}</h3>
                      </Link>
                      <p className="text-sm text-muted-foreground mb-3">{item.book.author}</p>
                    </div>
                    <button
                      onClick={() => removeCartMutation.mutate({ id: item.id })}
                      className="text-muted-foreground hover:text-destructive transition-colors shrink-0 self-start"
                      aria-label={t("wishlist.removeTooltip")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-auto">
                    <div className="flex items-center border rounded-lg overflow-hidden">
                      <button
                        onClick={() => item.quantity > 1 ? updateCartMutation.mutate({ id: item.id, data: { quantity: item.quantity - 1 } }) : removeCartMutation.mutate({ id: item.id })}
                        className="px-3 py-1.5 hover:bg-muted transition-colors"
                        disabled={updateCartMutation.isPending}
                        aria-label="-"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-4 py-1.5 text-sm font-semibold min-w-[2.5rem] text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateCartMutation.mutate({ id: item.id, data: { quantity: item.quantity + 1 } })}
                        className="px-3 py-1.5 hover:bg-muted transition-colors"
                        disabled={updateCartMutation.isPending}
                        aria-label="+"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">${(item.book.price * item.quantity).toFixed(2)}</p>
                      {item.quantity > 1 && (
                        <p className="text-xs text-muted-foreground">
                          {t("cart.each", { price: `$${item.book.price.toFixed(2)}` })}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="p-6 bg-card border rounded-xl shadow-sm sticky top-24">
              <h2 className="text-xl font-serif font-bold mb-5">{t("cart.orderSummary")}</h2>
              <div className="space-y-3 text-sm mb-4">
                {cart.items.map(item => (
                  <div key={item.id} className="flex justify-between text-muted-foreground">
                    <span className="truncate me-2">{item.book.title} × {item.quantity}</span>
                    <span className="shrink-0">${(item.book.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between font-bold text-lg mb-6">
                <span>{t("cart.subtotal")}</span>
                <span>${cart.subtotal.toFixed(2)}</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4 text-center">{t("cart.shippingNote")}</p>
              <Button size="lg" className="w-full rounded-full text-base font-semibold" onClick={() => setLocation("/checkout")}>
                {t("cart.checkout")}
                <ArrowRight className="ms-2 h-5 w-5" />
              </Button>
              <Button variant="ghost" size="sm" className="w-full mt-3" asChild>
                <Link href="/books">{t("cart.continueShopping")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
