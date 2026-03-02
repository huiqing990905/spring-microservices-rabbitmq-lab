"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { productApi, cartApi, inventoryApi, reviewApi, wishlistApi, Product, Inventory, Review, ReviewStats } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Package, Minus, Plus, ArrowLeft, ShoppingCart, Loader2, Star, Trash2, Heart } from "lucide-react";

function StarRating({ rating, onRate, interactive = false }: {
  rating: number;
  onRate?: (r: number) => void;
  interactive?: boolean;
}) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`h-4 w-4 ${s <= rating ? "fill-yellow-400 text-yellow-400" : "text-slate-300"} ${interactive ? "cursor-pointer" : ""}`}
          onClick={() => interactive && onRate?.(s)}
        />
      ))}
    </div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const productId = Number(id);

  const fetchReviews = async () => {
    try {
      const [revRes, statRes] = await Promise.all([
        reviewApi.list(productId, 0, 50),
        reviewApi.stats(productId),
      ]);
      if (revRes.data.success) {
        setReviews(revRes.data.data.content);
        if (user) {
          setHasReviewed(revRes.data.data.content.some((r) => r.userId === user.userId));
        }
      }
      if (statRes.data.success) setStats(statRes.data.data);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, invRes] = await Promise.all([
          productApi.getById(productId),
          inventoryApi.get(productId).catch(() => null),
        ]);
        if (prodRes.data.success) setProduct(prodRes.data.data);
        if (invRes?.data?.success) setInventory(invRes.data.data);
      } catch {
        toast.error("Failed to load product");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    fetchReviews();
    if (user) {
      wishlistApi.check(productId).then((res) => {
        if (res.data.success) setWishlisted(res.data.data);
      }).catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const toggleWishlist = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    try {
      if (wishlisted) {
        await wishlistApi.remove(productId);
        setWishlisted(false);
        toast.success("Removed from wishlist");
      } else {
        await wishlistApi.add(productId);
        setWishlisted(true);
        toast.success("Added to wishlist");
      }
    } catch {
      toast.error("Failed to update wishlist");
    }
  };

  const handleAddToCart = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (!product) return;
    setAdding(true);
    try {
      await cartApi.add({
        productId: product.id,
        quantity,
        productName: product.name,
        price: product.price.toFixed(2),
      });
      toast.success(`Added ${quantity}x ${product.name} to cart`);
    } catch {
      toast.error("Failed to add to cart");
    } finally {
      setAdding(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    setSubmitting(true);
    try {
      const res = await reviewApi.create(productId, { rating: newRating, comment: newComment });
      if (res.data.success) {
        toast.success("Review submitted");
        setNewComment("");
        setNewRating(5);
        fetchReviews();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    try {
      const res = await reviewApi.delete(productId, reviewId);
      if (res.data.success) {
        toast.success("Review deleted");
        fetchReviews();
      }
    } catch {
      toast.error("Failed to delete review");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center">
        <p className="text-lg text-muted-foreground">Product not found</p>
      </div>
    );
  }

  const available = inventory?.availableStock ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <Button variant="ghost" className="mb-6" onClick={() => router.back()}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        {/* Image */}
        <Card className="aspect-square flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <Package className="h-32 w-32 text-slate-400" />
          )}
        </Card>

        {/* Info */}
        <div className="flex flex-col gap-6">
          <div>
            <Badge variant="secondary" className="mb-2">{product.category?.name}</Badge>
            <h1 className="text-3xl font-bold">{product.name}</h1>
            {stats && stats.totalReviews > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <StarRating rating={Math.round(stats.averageRating)} />
                <span className="text-sm text-muted-foreground">
                  {stats.averageRating.toFixed(1)} ({stats.totalReviews} {stats.totalReviews === 1 ? "review" : "reviews"})
                </span>
              </div>
            )}
            <p className="mt-2 text-muted-foreground">{product.description}</p>
          </div>

          <div className="text-4xl font-bold">${product.price.toFixed(2)}</div>

          <div className="text-sm text-muted-foreground">
            {available > 0 ? (
              <span className="text-green-600 font-medium">{available} in stock</span>
            ) : (
              <span className="text-red-600 font-medium">Out of stock</span>
            )}
          </div>

          {/* Quantity selector */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">Quantity</span>
            <div className="flex items-center rounded-md border">
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-r-none"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-12 text-center text-sm font-medium">{quantity}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-l-none"
                onClick={() => setQuantity(Math.min(available || 99, quantity + 1))}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              size="lg"
              className="flex-1 sm:flex-none"
              onClick={handleAddToCart}
              disabled={adding || available === 0}
            >
              {adding ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="mr-2 h-4 w-4" />
              )}
              Add to Cart
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={toggleWishlist}
            >
              <Heart className={`h-4 w-4 ${wishlisted ? "fill-red-500 text-red-500" : ""}`} />
            </Button>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <Separator className="my-10" />

      <div className="max-w-3xl">
        <h2 className="text-xl font-bold mb-6">
          Customer Reviews
          {stats && stats.totalReviews > 0 && (
            <span className="text-base font-normal text-muted-foreground ml-2">
              ({stats.totalReviews})
            </span>
          )}
        </h2>

        {/* Write review */}
        {user && !hasReviewed && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-base">Write a Review</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-sm">Rating:</span>
                <StarRating rating={newRating} onRate={setNewRating} interactive />
              </div>
              <Textarea
                placeholder="Share your experience with this product..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows={3}
              />
              <Button onClick={handleSubmitReview} disabled={submitting}>
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Submit Review
              </Button>
            </CardContent>
          </Card>
        )}

        {hasReviewed && (
          <p className="text-sm text-muted-foreground mb-6">You have already reviewed this product.</p>
        )}

        {/* Review list */}
        {reviews.length === 0 ? (
          <p className="text-muted-foreground">No reviews yet. Be the first to review!</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <Card key={review.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                        {review.username[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{review.username}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StarRating rating={review.rating} />
                      {user && review.userId === user.userId && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDeleteReview(review.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-muted-foreground mt-2">{review.comment}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
