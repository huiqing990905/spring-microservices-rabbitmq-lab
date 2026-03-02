"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { wishlistApi, productApi, WishlistItem, Product } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Heart, Package, ShoppingCart, Trash2 } from "lucide-react";

interface WishlistProduct extends WishlistItem {
  product?: Product;
}

export default function WishlistPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchWishlist();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchWishlist = async () => {
    try {
      const res = await wishlistApi.list();
      if (res.data.success) {
        const wishItems = res.data.data;
        const enriched: WishlistProduct[] = await Promise.all(
          wishItems.map(async (w) => {
            try {
              const pRes = await productApi.getById(w.productId);
              return { ...w, product: pRes.data.success ? pRes.data.data : undefined };
            } catch {
              return { ...w };
            }
          })
        );
        setItems(enriched);
      }
    } catch {
      toast.error("Failed to load wishlist");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (productId: number) => {
    try {
      const res = await wishlistApi.remove(productId);
      if (res.data.success) {
        setItems((prev) => prev.filter((i) => i.productId !== productId));
        toast.success("Removed from wishlist");
      }
    } catch {
      toast.error("Failed to remove");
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
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold mb-6">My Wishlist</h1>

      {items.length === 0 ? (
        <div className="text-center py-20">
          <Heart className="mx-auto h-16 w-16 text-muted-foreground/50" />
          <p className="mt-4 text-lg text-muted-foreground">Your wishlist is empty</p>
          <Button className="mt-4" onClick={() => router.push("/")}>
            Browse Products
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <Link href={`/products/${item.productId}`}>
                <div className="aspect-square bg-slate-100 flex items-center justify-center overflow-hidden">
                  {item.product?.imageUrl ? (
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      className="h-full w-full object-cover hover:scale-105 transition-transform"
                    />
                  ) : (
                    <Package className="h-16 w-16 text-slate-400" />
                  )}
                </div>
              </Link>
              <CardContent className="p-4">
                <Link href={`/products/${item.productId}`} className="font-medium hover:underline line-clamp-1">
                  {item.product?.name || `Product #${item.productId}`}
                </Link>
                {item.product && (
                  <p className="text-lg font-bold mt-1">${item.product.price.toFixed(2)}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Added {new Date(item.createdAt).toLocaleDateString()}
                </p>
                <div className="flex gap-2 mt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => router.push(`/products/${item.productId}`)}
                  >
                    <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                    View
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => handleRemove(item.productId)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
