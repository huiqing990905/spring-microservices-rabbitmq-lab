"use client";

import { useEffect, useState } from "react";
import { productApi, orderApi, inventoryApi, adminUserApi, Order, Product, Inventory, UserDTO } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Package, ShoppingCart, DollarSign, Users,
  AlertTriangle, ArrowRight, Clock, CheckCircle, XCircle,
} from "lucide-react";

interface StockAlert {
  product: Product;
  inventory: Inventory;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalUsers: 0,
    totalOrders: 0,
    paidOrders: 0,
    pendingOrders: 0,
    cancelledOrders: 0,
    revenue: 0,
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [stockAlerts, setStockAlerts] = useState<StockAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, orderRes, userRes] = await Promise.all([
          productApi.list(0, 100),
          orderApi.list(0, 50),
          adminUserApi.list(0, 1).catch(() => null),
        ]);

        const products = prodRes.data.success ? prodRes.data.data.content : [];
        const totalProducts = prodRes.data.success ? prodRes.data.data.totalElements : 0;
        const orders = orderRes.data.success ? orderRes.data.data.content : [];
        const totalOrders = orderRes.data.success ? orderRes.data.data.totalElements : 0;
        const totalUsers = userRes?.data?.success ? userRes.data.data.totalElements : 0;

        const paidOrders = orders.filter((o: Order) => o.status === "PAID");
        const pendingOrders = orders.filter((o: Order) => o.status === "PENDING");
        const cancelledOrders = orders.filter((o: Order) => o.status === "CANCELLED");

        setStats({
          totalProducts,
          totalUsers,
          totalOrders,
          paidOrders: paidOrders.length,
          pendingOrders: pendingOrders.length,
          cancelledOrders: cancelledOrders.length,
          revenue: paidOrders.reduce((sum: number, o: Order) => sum + o.totalAmount, 0),
        });
        setRecentOrders(orders.slice(0, 8));

        // Low stock alerts
        const alerts: StockAlert[] = [];
        for (const product of products.slice(0, 20)) {
          try {
            const invRes = await inventoryApi.get(product.id);
            if (invRes.data.success && invRes.data.data.availableStock < 10) {
              alerts.push({ product, inventory: invRes.data.data });
            }
          } catch {
            /* no inventory = also an alert */
          }
        }
        setStockAlerts(alerts);
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const statCards = [
    { title: "Total Products", value: stats.totalProducts, icon: Package, color: "text-blue-600 bg-blue-50", href: "/admin/products" },
    { title: "Total Users", value: stats.totalUsers, icon: Users, color: "text-violet-600 bg-violet-50", href: "/admin/users" },
    { title: "Total Orders", value: stats.totalOrders, icon: ShoppingCart, color: "text-green-600 bg-green-50", href: "/admin/orders" },
    { title: "Revenue", value: `$${stats.revenue.toFixed(2)}`, icon: DollarSign, color: "text-emerald-600 bg-emerald-50", href: "/admin/orders" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-2xl font-bold mt-1">{loading ? "..." : stat.value}</p>
                  </div>
                  <div className={`rounded-lg p-3 ${stat.color}`}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Order status breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Order Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-600" />
                <span className="text-sm">Pending</span>
              </div>
              <Badge variant="outline" className="font-bold">{stats.pendingOrders}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-sm">Paid</span>
              </div>
              <Badge variant="default" className="font-bold">{stats.paidOrders}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-600" />
                <span className="text-sm">Cancelled</span>
              </div>
              <Badge variant="destructive" className="font-bold">{stats.cancelledOrders}</Badge>
            </div>
            <div className="pt-2 border-t">
              <Link href="/admin/orders">
                <Button variant="ghost" size="sm" className="w-full justify-between">
                  View all orders <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Low stock alerts */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stockAlerts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">All products well stocked</p>
            ) : (
              <div className="space-y-3">
                {stockAlerts.slice(0, 5).map((alert) => (
                  <div key={alert.product.id} className="flex items-center justify-between">
                    <span className="text-sm truncate max-w-[160px]">{alert.product.name}</span>
                    <Badge variant={alert.inventory.availableStock <= 0 ? "destructive" : "outline"} className="font-mono">
                      {alert.inventory.availableStock} left
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            <div className="pt-3 border-t mt-3">
              <Link href="/admin/inventory">
                <Button variant="ghost" size="sm" className="w-full justify-between">
                  Manage inventory <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Quick actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link href="/admin/products">
              <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                <Package className="h-4 w-4" /> Add New Product
              </Button>
            </Link>
            <Link href="/admin/inventory">
              <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                <AlertTriangle className="h-4 w-4" /> Restock Inventory
              </Button>
            </Link>
            <Link href="/admin/orders">
              <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                <ShoppingCart className="h-4 w-4" /> View Orders
              </Button>
            </Link>
            <Link href="/admin/users">
              <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                <Users className="h-4 w-4" /> Manage Users
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Recent orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Recent Orders</CardTitle>
          <Link href="/admin/orders">
            <Button variant="ghost" size="sm">View all <ArrowRight className="ml-1 h-4 w-4" /></Button>
          </Link>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <p className="text-muted-foreground text-sm py-4 text-center">No orders yet</p>
          ) : (
            <div className="space-y-2">
              {recentOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between py-2.5 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-muted-foreground">#{order.id}</span>
                    <div>
                      <span className="text-sm font-medium">
                        {order.items.map((i) => i.productName).join(", ")}
                      </span>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium">${order.totalAmount.toFixed(2)}</span>
                    <Badge
                      variant={
                        order.status === "PAID" ? "default" :
                        order.status === "CANCELLED" ? "destructive" : "outline"
                      }
                    >
                      {order.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
