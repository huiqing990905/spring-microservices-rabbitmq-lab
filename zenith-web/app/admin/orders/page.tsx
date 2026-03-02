"use client";

import { useEffect, useState, useCallback } from "react";
import { orderApi, Order } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Clock, Eye, XCircle, Truck, PackageCheck } from "lucide-react";

const ALL_STATUSES = ["ALL", "PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const fetchOrders = useCallback(async (p = 0) => {
    try {
      const res = filter === "ALL"
        ? await orderApi.adminAll(p, 20)
        : await orderApi.adminByStatus(filter, p, 20);
      if (res.data.success) {
        setOrders(res.data.data.content);
        setTotalPages(res.data.data.totalPages);
        setPage(res.data.data.number);
        setTotalElements(res.data.data.totalElements);
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    fetchOrders(0);
  }, [fetchOrders]);

  useEffect(() => {
    const interval = setInterval(() => fetchOrders(page), 5000);
    return () => clearInterval(interval);
  }, [fetchOrders, page]);

  const handleCancel = async (order: Order) => {
    if (!confirm(`Cancel Order #${order.id}?`)) return;
    try {
      const res = await orderApi.cancel(order.id);
      if (res.data.success) {
        toast.success(`Order #${order.id} cancelled`);
        fetchOrders(page);
        if (selectedOrder?.id === order.id) setSelectedOrder(res.data.data);
      } else {
        toast.error(res.data.message);
      }
    } catch { toast.error("Failed to cancel order"); }
  };

  const handleStatusUpdate = async (order: Order, newStatus: string) => {
    try {
      const res = await orderApi.updateStatus(order.id, newStatus);
      if (res.data.success) {
        toast.success(`Order #${order.id} → ${newStatus}`);
        fetchOrders(page);
        if (selectedOrder?.id === order.id) setSelectedOrder(res.data.data);
      } else {
        toast.error(res.data.message);
      }
    } catch { toast.error("Failed to update status"); }
  };

  const statusBadge = (status: string) => {
    const v = status === "PAID" ? "default"
      : status === "SHIPPED" ? "secondary"
      : status === "DELIVERED" ? "default"
      : status === "CANCELLED" ? "destructive"
      : "outline";
    return (
      <Badge variant={v} className={status === "DELIVERED" ? "bg-green-600" : status === "SHIPPED" ? "bg-blue-500 text-white" : ""}>
        {status}
      </Badge>
    );
  };

  const actionButtons = (order: Order) => (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedOrder(order)}>
        <Eye className="h-4 w-4" />
      </Button>
      {order.status === "PENDING" && (
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleCancel(order)}>
          <XCircle className="h-4 w-4" />
        </Button>
      )}
      {order.status === "PAID" && (
        <Button variant="ghost" size="sm" className="h-8 text-blue-600" onClick={() => handleStatusUpdate(order, "SHIPPED")}>
          <Truck className="mr-1 h-3.5 w-3.5" /> Ship
        </Button>
      )}
      {order.status === "SHIPPED" && (
        <Button variant="ghost" size="sm" className="h-8 text-green-600" onClick={() => handleStatusUpdate(order, "DELIVERED")}>
          <PackageCheck className="mr-1 h-3.5 w-3.5" /> Deliver
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Orders</h1>
          <p className="text-sm text-muted-foreground mt-1">{totalElements} orders {filter !== "ALL" ? `(${filter})` : "total"}</p>
        </div>
        <p className="text-sm text-muted-foreground flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" /> Auto-refresh every 5s
        </p>
      </div>

      {/* Status filter */}
      <div className="flex gap-2 flex-wrap">
        {ALL_STATUSES.map((s) => (
          <Button
            key={s}
            variant={filter === s ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(s)}
          >
            {s}
          </Button>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Order</TableHead>
                <TableHead className="w-16">User</TableHead>
                <TableHead>Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No orders
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-sm">#{order.id}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">#{order.userId}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {order.items.slice(0, 2).map((i, idx) => (
                          <span key={idx}>
                            {idx > 0 && ", "}
                            {i.productName} <span className="text-muted-foreground">x{i.quantity}</span>
                          </span>
                        ))}
                        {order.items.length > 2 && (
                          <span className="text-muted-foreground"> +{order.items.length - 2} more</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">${order.totalAmount.toFixed(2)}</TableCell>
                    <TableCell>{statusBadge(order.status)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(order.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">{actionButtons(order)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 p-4 border-t">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => fetchOrders(page - 1)}>Previous</Button>
            <span className="flex items-center text-sm text-muted-foreground">Page {page + 1} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => fetchOrders(page + 1)}>Next</Button>
          </div>
        )}
      </Card>

      {/* Order detail dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => { if (!open) setSelectedOrder(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              Order #{selectedOrder?.id}
              {selectedOrder && statusBadge(selectedOrder.status)}
            </DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">User ID</p>
                  <p className="font-medium">{selectedOrder.userId}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Last Updated</p>
                  <p className="font-medium">{new Date(selectedOrder.updatedAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total</p>
                  <p className="font-medium text-lg">${selectedOrder.totalAmount.toFixed(2)}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Items</p>
                <div className="rounded-lg border divide-y">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="font-medium text-sm">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">Product #{item.productId}</p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="font-medium">${(item.price * item.quantity).toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">${item.price.toFixed(2)} x {item.quantity}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status flow buttons */}
              <div className="flex gap-2">
                {selectedOrder.status === "PENDING" && (
                  <Button variant="destructive" className="flex-1" onClick={() => handleCancel(selectedOrder)}>
                    <XCircle className="mr-2 h-4 w-4" /> Cancel
                  </Button>
                )}
                {selectedOrder.status === "PAID" && (
                  <Button className="flex-1 bg-blue-500 hover:bg-blue-600" onClick={() => handleStatusUpdate(selectedOrder, "SHIPPED")}>
                    <Truck className="mr-2 h-4 w-4" /> Mark as Shipped
                  </Button>
                )}
                {selectedOrder.status === "SHIPPED" && (
                  <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={() => handleStatusUpdate(selectedOrder, "DELIVERED")}>
                    <PackageCheck className="mr-2 h-4 w-4" /> Mark as Delivered
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
