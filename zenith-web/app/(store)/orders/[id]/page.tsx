"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { orderApi, paymentApi, productApi, Order, Payment, Product } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Loader2,
  ArrowLeft,
  CreditCard,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";

const statusConfig: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    icon: typeof Clock;
    color: string;
  }
> = {
  PENDING: { label: "Pending Payment", variant: "outline", icon: Clock, color: "text-yellow-600" },
  PAID: { label: "Paid", variant: "default", icon: CheckCircle2, color: "text-green-600" },
  SHIPPED: { label: "Shipped", variant: "secondary", icon: Package, color: "text-blue-600" },
  DELIVERED: { label: "Delivered", variant: "default", icon: CheckCircle2, color: "text-green-700" },
  CANCELLED: { label: "Cancelled", variant: "destructive", icon: XCircle, color: "text-red-600" },
};

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [productImages, setProductImages] = useState<Record<number, string | null>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }

    const fetchData = async () => {
      try {
        const orderRes = await orderApi.getById(Number(id));
        if (!orderRes.data.success) {
          toast.error("Order not found");
          router.push("/orders");
          return;
        }
        const o = orderRes.data.data;
        setOrder(o);

        if (o.status === "PAID") {
          try {
            const payRes = await paymentApi.getByOrderId(o.id);
            if (payRes.data.success) setPayment(payRes.data.data);
          } catch { /* no payment record */ }
        }

        const images: Record<number, string | null> = {};
        await Promise.all(
          o.items.map(async (item) => {
            try {
              const res = await productApi.getById(item.productId);
              if (res.data.success) images[item.productId] = res.data.data.imageUrl;
            } catch {
              images[item.productId] = null;
            }
          })
        );
        setProductImages(images);
      } catch {
        toast.error("Failed to load order");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, user, router]);

  const handleCancel = async () => {
    if (!order) return;
    try {
      const res = await orderApi.cancel(order.id);
      if (res.data.success) {
        toast.success("Order cancelled");
        setOrder(res.data.data);
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to cancel");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-lg text-muted-foreground">Order not found</p>
        <Button className="mt-4" onClick={() => router.push("/orders")}>
          Back to Orders
        </Button>
      </div>
    );
  }

  const cfg = statusConfig[order.status] || statusConfig.PENDING;
  const StatusIcon = cfg.icon;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      <Button variant="ghost" className="mb-6" onClick={() => router.push("/orders")}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Orders
      </Button>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Order #{order.id}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Placed on {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <Badge variant={cfg.variant} className="text-sm px-3 py-1">
          <StatusIcon className="mr-1.5 h-3.5 w-3.5" />
          {cfg.label}
        </Badge>
      </div>

      {/* Items */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Items ({order.items.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                {productImages[item.productId] ? (
                  <img
                    src={productImages[item.productId]!}
                    alt={item.productName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Package className="h-6 w-6 text-slate-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <Link
                  href={`/products/${item.productId}`}
                  className="font-medium hover:underline truncate block"
                >
                  {item.productName}
                </Link>
                <p className="text-sm text-muted-foreground">
                  ${item.price.toFixed(2)} x {item.quantity}
                </p>
              </div>
              <div className="font-semibold shrink-0">
                ${(item.price * item.quantity).toFixed(2)}
              </div>
            </div>
          ))}

          <Separator />

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>${order.totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className="text-green-600">Free</span>
            </div>
            <Separator />
            <div className="flex justify-between text-base font-bold pt-1">
              <span>Total</span>
              <span>${order.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment info */}
      {payment && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Payment Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Transaction ID</p>
                <p className="font-mono font-medium">{payment.transactionId}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Amount</p>
                <p className="font-medium">${payment.amount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <Badge variant="default">{payment.status}</Badge>
              </div>
              <div>
                <p className="text-muted-foreground">Paid at</p>
                <p className="font-medium">{new Date(payment.createdAt).toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Timeline */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 rounded-full bg-primary" />
              <span className="text-muted-foreground">
                Order created — {new Date(order.createdAt).toLocaleString()}
              </span>
            </div>
            {["PAID", "SHIPPED", "DELIVERED"].includes(order.status) && payment && (
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-muted-foreground">
                  Payment received — {new Date(payment.createdAt).toLocaleString()}
                </span>
              </div>
            )}
            {["SHIPPED", "DELIVERED"].includes(order.status) && (
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-blue-500" />
                <span className="text-muted-foreground">
                  Order shipped
                </span>
              </div>
            )}
            {order.status === "DELIVERED" && (
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-green-600" />
                <span className="text-muted-foreground">
                  Order delivered — {new Date(order.updatedAt).toLocaleString()}
                </span>
              </div>
            )}
            {order.status === "CANCELLED" && (
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-red-500" />
                <span className="text-muted-foreground">
                  Order cancelled — {new Date(order.updatedAt).toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      {order.status === "PENDING" && (
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleCancel}>
            Cancel Order
          </Button>
          <Button onClick={() => router.push(`/payment/${order.id}`)}>
            <CreditCard className="mr-2 h-4 w-4" />
            Pay Now
          </Button>
        </div>
      )}
    </div>
  );
}
