import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useListOrders, getListOrdersQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Package, ArrowRight, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  shipped: "bg-purple-100 text-purple-800 border-purple-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

export default function Orders() {
  const { data: orders, isLoading } = useListOrders({ query: { queryKey: getListOrdersQueryKey() } });
  const { t, i18n } = useTranslation();

  const statusLabel = (status: string) => {
    const map: Record<string, string> = {
      pending: t("orders.statusPending"),
      confirmed: t("orders.statusConfirmed"),
      shipped: t("orders.statusShipped"),
      delivered: t("orders.statusDelivered"),
      cancelled: t("orders.statusCancelled"),
    };
    return map[status] || status;
  };

  const locale = i18n.language?.startsWith("ar") ? "ar" : "en-US";

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <h1 className="text-3xl font-serif font-bold mb-8">{t("orders.title")}</h1>
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        </div>
      </Layout>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <div className="bg-muted/30 rounded-2xl p-12">
            <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-serif font-bold mb-2">{t("orders.empty")}</h2>
            <p className="text-muted-foreground mb-6">{t("orders.emptyDesc")}</p>
            <Button asChild size="lg" className="rounded-full px-8">
              <Link href="/books">{t("orders.startShopping")}</Link>
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <h1 className="text-3xl font-serif font-bold mb-8">{t("orders.title")}</h1>
        <div className="space-y-4">
          {[...orders].reverse().map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <div className="flex items-center gap-5 p-5 bg-card border rounded-xl shadow-sm hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group">
                <div className="flex-shrink-0 bg-primary/10 p-3 rounded-xl">
                  <Package className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1 flex-wrap">
                    <p className="font-semibold text-foreground">{t("orders.orderNumber", { id: order.id })}</p>
                    <Badge className={`text-xs font-semibold border ${statusColors[order.status] || "bg-gray-100 text-gray-800"}`}>
                      {statusLabel(order.status)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" })}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {t("orders.items", { count: order.items.length })} · {order.customerName}
                  </p>
                </div>
                <div className="text-end shrink-0">
                  <p className="font-bold text-lg">${order.totalAmount.toFixed(2)}</p>
                  <ArrowRight className="h-4 w-4 text-muted-foreground ms-auto mt-1 group-hover:text-primary transition-colors" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
