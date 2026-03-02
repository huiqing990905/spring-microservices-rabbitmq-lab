"use client";

import Link from "next/link";
import { Product } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, Star } from "lucide-react";

interface ProductCardProps {
  product: Product;
  rating?: number;
  reviewCount?: number;
}

export function ProductCard({ product, rating, reviewCount }: ProductCardProps) {
  return (
    <Link href={`/products/${product.id}`}>
      <Card className="group overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
        <div className="aspect-square bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <Package className="h-16 w-16 text-slate-400 group-hover:text-slate-500 transition-colors" />
          )}
        </div>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold truncate">{product.name}</h3>
              <p className="text-sm text-muted-foreground truncate">{product.description}</p>
            </div>
            <Badge variant="secondary" className="shrink-0">
              {product.category?.name}
            </Badge>
          </div>
          {rating != null && reviewCount != null && reviewCount > 0 && (
            <div className="mt-2 flex items-center gap-1.5">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-3 w-3 ${s <= Math.round(rating) ? "fill-yellow-400 text-yellow-400" : "text-slate-300"}`}
                  />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">({reviewCount})</span>
            </div>
          )}
          <p className="mt-2 text-lg font-bold">${product.price.toFixed(2)}</p>
        </CardContent>
      </Card>
    </Link>
  );
}
