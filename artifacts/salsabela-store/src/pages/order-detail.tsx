import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Package, ArrowLeft, MapPin, User, Mail, Phone } from "lucide-react";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  shipped: "bg-purple-100 text-purple-800 border-purple-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

const statusSteps = ["pending", "confirmed", "shipped", "delivered"];

export default function OrderDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id || "0");

  const { data: order, isLoading } = useGetOrder(id, { query: { enabled: !!id, queryKey: getGetOrderQueryKey(id) } });

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <Skeleton className="h-8 w-48 mb-6" />
          <Skeleton className="h-48 rounded-xl mb-4" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </Layout>
    );
  }

  if (!order) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-serif font-bold mb-2">Order not found</h2>
          <Button asChild><Link href="/orders">Back to Orders</Link></Button>
        </div>
      </Layout>
    );
  }

  const stepIndex = statusSteps.indexOf(order.status);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Button variant="ghost" size="sm" className="mb-6 text-muted-foreground hover:text-foreground" asChild>
          <Link href="/orders"><ArrowLeft className="h-4 w-4 mr-2" />Back to Orders</Link>
        </Button>

        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-serif font-bold">Order #{order.id}</h1>
          <Badge className={`text-sm font-semibold border px-3 py-1 ${statusColors[order.status] || "bg-gray-100 text-gray-800"}`}>
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </Badge>
        </div>

        {/* Progress Steps */}
        {order.status !== "cancelled" && (
          <div className="p-6 bg-card border rounded-xl shadow-sm mb-5">
            <div className="flex items-center justify-between relative">
              <div className="absolute left-0 right-0 top-4 h-0.5 bg-muted-foreground/20 z-0" />
              <div className="absolute left-0 top-4 h-0.5 bg-primary z-0 transition-all duration-700"
                style={{ width: `${stepIndex === -1 ? 0 : (stepIndex / (statusSteps.length - 1)) * 100}%` }}
              />
              {statusSteps.map((step, i) => (
                <div key={step} className="flex flex-col items-center z-10">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${i <= stepIndex ? "bg-primary border-primary text-white" : "bg-background border-muted-foreground/30 text-muted-foreground"}`}>
                    {i < stepIndex ? "✓" : i + 1}
                  </div>
                  <p className={`text-xs mt-2 font-medium capitalize ${i <= stepIndex ? "text-primary" : "text-muted-foreground"}`}>{step}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          {/* Customer Info */}
          <div className="p-5 bg-card border rounded-xl shadow-sm">
            <h3 className="font-serif font-bold mb-4 text-lg">Customer Details</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <User className="h-4 w-4 text-primary shrink-0" />
                <span>{order.customerName}</span>
              </div>
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <Mail className="h-4 w-4 text-primary shrink-0" />
                <span>{order.customerEmail}</span>
              </div>
              {order.customerPhone && (
                <div className="flex items-center gap-2.5 text-muted-foreground">
                  <Phone className="h-4 w-4 text-primary shrink-0" />
                  <span>{order.customerPhone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Shipping Info */}
          <div className="p-5 bg-card border rounded-xl shadow-sm">
            <h3 className="font-serif font-bold mb-4 text-lg">Shipping Address</h3>
            <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p>{order.shippingAddress}</p>
                <p>{order.city}, {order.country}</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">Ordered on {new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
          </div>
        </div>

        {/* Order Items */}
        <div className="p-5 bg-card border rounded-xl shadow-sm mb-5">
          <h3 className="font-serif font-bold mb-4 text-lg">Order Items</h3>
          <div className="space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium">{item.bookTitle}</p>
                  <p className="text-sm text-muted-foreground">{item.bookAuthor} &bull; Qty: {item.quantity}</p>
                </div>
                <p className="font-semibold">${(item.price * item.quantity).toFixed(2)}</p>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>${order.totalAmount.toFixed(2)}</span>
          </div>
        </div>

        <Button asChild variant="outline" size="lg" className="rounded-full px-8">
          <Link href="/books">Continue Shopping</Link>
        </Button>
      </div>
    </Layout>
  );
}
