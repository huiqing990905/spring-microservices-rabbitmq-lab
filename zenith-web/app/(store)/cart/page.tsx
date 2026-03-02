"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cartApi, orderApi, productApi, CartItem, Product } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Trash2, ShoppingBag, Loader2, ArrowLeft, Minus, Plus, Package } from "lucide-react";

interface CartItemWithProduct extends CartItem {
  product?: Product;
}

export default function CartPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<CartItemWithProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);

  const fetchCart = async () => {
    try {
      const res = await cartApi.get();
      if (res.data.success) {
        const cartItems: CartItemWithProduct[] = res.data.data || [];
        const enriched = await Promise.all(
          cartItems.map(async (item) => {
            try {
              const pRes = await productApi.getById(item.productId);
              return { ...item, product: pRes.data.success ? pRes.data.data : undefined };
            } catch {
              return item;
            }
          })
        );
        setItems(enriched);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchCart();
  }, [user, router]);

  const handleRemove = async (productId: number) => {
    try {
      await cartApi.remove(productId);
      setItems(items.filter((i) => i.productId !== productId));
      toast.success("Item removed");
    } catch {
      toast.error("Failed to remove item");
    }
  };

  const handleUpdateQuantity = async (item: CartItemWithProduct, newQty: number) => {
    if (newQty < 1) return;
    try {
      await cartApi.remove(item.productId);
      await cartApi.add({
        productId: item.productId,
        quantity: newQty,
        productName: item.productName,
        price: item.price,
      });
      setItems(items.map((i) =>
        i.productId === item.productId ? { ...i, quantity: newQty } : i
      ));
    } catch {
      toast.error("Failed to update quantity");
    }
  };

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setOrdering(true);
    try {
      const orderItems = items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        price: parseFloat(item.price),
        quantity: item.quantity,
      }));
      const res = await orderApi.create(orderItems);
      if (res.data.success) {
        await cartApi.clear();
        toast.success("Order placed! Redirecting to payment...");
        router.push(`/payment/${res.data.data.id}`);
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to place order");
    } finally {
      setOrdering(false);
    }
  };

  const total = items.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0);
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      <Button variant="ghost" className="mb-6" onClick={() => router.push("/")}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Continue Shopping
      </Button>

      <h1 className="text-2xl font-bold mb-6">Shopping Cart</h1>

      {items.length === 0 ? (
        <div className="text-center py-20">
          <ShoppingBag className="mx-auto h-16 w-16 text-muted-foreground/50" />
          <p className="mt-4 text-lg text-muted-foreground">Your cart is empty</p>
          <Button className="mt-4" onClick={() => router.push("/")}>
            Browse Products
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-0 divide-y">
              {items.map((item) => (
                <div key={item.productId} className="flex items-center gap-4 p-4">
                  {/* Product image */}
                  <Link href={`/products/${item.productId}`} className="shrink-0">
                    {item.product?.imageUrl ? (
                      <img src={item.product.imageUrl} alt={item.productName} className="h-20 w-20 rounded-lg object-cover" />
                    ) : (
                      <div className="h-20 w-20 rounded-lg bg-muted flex items-center justify-center">
                        <Package className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                  </Link>

                  {/* Product info */}
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.productId}`} className="font-medium hover:underline">
                      {item.productName}
                    </Link>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      ${parseFloat(item.price).toFixed(2)} each
                    </p>

                    {/* Quantity controls */}
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center rounded-md border">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-r-none"
                          onClick={() => handleUpdateQuantity(item, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-l-none"
                          onClick={() => handleUpdateQuantity(item, item.quantity + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Price + remove */}
                  <div className="text-right shrink-0">
                    <p className="font-semibold">${(parseFloat(item.price) * item.quantity).toFixed(2)}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-1 h-7 text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => handleRemove(item.productId)}
                    >
                      <Trash2 className="h-3 w-3 mr-1" /> Remove
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal ({itemCount} items)</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <Button className="w-full" size="lg" onClick={handleCheckout} disabled={ordering}>
                {ordering ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {ordering ? "Placing order..." : "Proceed to Checkout"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
