"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { orderApi, Order } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Package, CreditCard, Clock, ChevronRight } from "lucide-react";

const statusConfig: Record<string, { color: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { color: "text-yellow-600", variant: "outline" },
  PAID: { color: "text-green-600", variant: "default" },
  SHIPPED: { color: "text-blue-600", variant: "secondary" },
  DELIVERED: { color: "text-green-700", variant: "default" },
  CANCELLED: { color: "text-red-600", variant: "destructive" },
};

export default function OrdersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await orderApi.list(0, 50);
      if (res.data.success) setOrders(res.data.data.content);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [user, router, fetchOrders]);

  const handleCancel = async (orderId: number) => {
    try {
      const res = await orderApi.cancel(orderId);
      if (res.data.success) {
        toast.success("Order cancelled");
        fetchOrders();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to cancel order");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <Package className="mx-auto h-16 w-16 text-muted-foreground/50" />
          <p className="mt-4 text-lg text-muted-foreground">No orders yet</p>
          <Button className="mt-4" onClick={() => router.push("/")}>Start Shopping</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> Auto-refreshing every 5 seconds
          </p>
          {orders.map((order) => {
            const cfg = statusConfig[order.status] || statusConfig.PENDING;
            return (
              <Card key={order.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => router.push(`/orders/${order.id}`)}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">Order #{order.id}</span>
                      <Badge variant={cfg.variant}>{order.status}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>

                  <div className="space-y-1 mb-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          {item.productName} x {item.quantity}
                        </span>
                        <span>${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t">
                    <span className="font-bold">${order.totalAmount.toFixed(2)}</span>
                    <div className="flex gap-2">
                      {order.status === "PENDING" && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); handleCancel(order.id); }}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); router.push(`/payment/${order.id}`); }}
                          >
                            <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                            Pay Now
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
