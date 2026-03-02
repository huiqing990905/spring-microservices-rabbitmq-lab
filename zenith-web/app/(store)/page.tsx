"use client";

import { useEffect, useState, useCallback } from "react";
import { productApi, reviewApi, Product, Category, ReviewStats } from "@/lib/api";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Loader2, SlidersHorizontal, X } from "lucide-react";

const sortOptions = [
  { value: "default", label: "Default" },
  { value: "price,asc", label: "Price: Low to High" },
  { value: "price,desc", label: "Price: High to Low" },
  { value: "createdAt,desc", label: "Newest First" },
  { value: "name,asc", label: "Name: A-Z" },
];

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [statsMap, setStatsMap] = useState<Record<number, ReviewStats>>({});

  const fetchProducts = useCallback(async (p = 0) => {
    setLoading(true);
    try {
      const res = await productApi.advancedSearch({
        keyword: searchKeyword.trim() || undefined,
        categoryId: selectedCategory ?? undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        sort: sortBy !== "default" ? sortBy : undefined,
        page: p,
      });

      if (res.data.success) {
        const items = res.data.data.content;
        setProducts(items);
        setTotalPages(res.data.data.totalPages);
        setTotalElements(res.data.data.totalElements);
        setPage(res.data.data.number);

        const map: Record<number, ReviewStats> = {};
        await Promise.all(
          items.map(async (prod) => {
            try {
              const sr = await reviewApi.stats(prod.id);
              if (sr.data.success) map[prod.id] = sr.data.data;
            } catch { /* ignore */ }
          })
        );
        setStatsMap(map);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [searchKeyword, selectedCategory, sortBy, minPrice, maxPrice]);

  const fetchCategories = async () => {
    try {
      const res = await productApi.getCategories();
      if (res.data.success) setCategories(res.data.data);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts(0);
  }, [fetchProducts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts(0);
  };

  const clearFilters = () => {
    setSearchKeyword("");
    setSelectedCategory(null);
    setSortBy("default");
    setMinPrice("");
    setMaxPrice("");
  };

  const hasActiveFilters = searchKeyword || selectedCategory || sortBy !== "default" || minPrice || maxPrice;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      {/* Hero */}
      <div className="mb-10 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Discover Amazing Products
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          High-quality products from around the world
        </p>
      </div>

      {/* Search + Sort row */}
      <div className="mx-auto mb-4 max-w-3xl flex gap-2">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Search products..."
              className="pl-9"
            />
          </div>
          <Button type="submit">Search</Button>
        </form>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setShowFilters(!showFilters)}
          className={showFilters ? "bg-primary text-primary-foreground" : ""}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
      </div>

      {/* Filter bar */}
      {showFilters && (
        <div className="mx-auto mb-6 max-w-3xl flex flex-wrap items-center gap-3 rounded-lg border bg-white p-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium shrink-0">Sort:</span>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-44 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium shrink-0">Price:</span>
            <Input
              type="number"
              placeholder="Min"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-24 h-9"
            />
            <span className="text-muted-foreground">—</span>
            <Input
              type="number"
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-24 h-9"
            />
          </div>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="mr-1 h-3 w-3" /> Clear
            </Button>
          )}
        </div>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <div className="mb-8 flex flex-wrap justify-center gap-2">
          <Button
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(null)}
          >
            All
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.name}
            </Button>
          ))}
        </div>
      )}

      {/* Results info */}
      {!loading && (
        <p className="mb-4 text-sm text-muted-foreground">
          {totalElements} product{totalElements !== 1 ? "s" : ""} found
        </p>
      )}

      {/* Products grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-lg border bg-white overflow-hidden">
              <Skeleton className="aspect-square w-full" />
              <div className="p-4 space-y-3">
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-6 w-20" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-lg">No products found</p>
          {hasActiveFilters && (
            <Button className="mt-4" variant="outline" onClick={clearFilters}>
              Clear Filters
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                rating={statsMap[product.id]?.averageRating}
                reviewCount={statsMap[product.id]?.totalReviews}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => fetchProducts(page - 1)}
              >
                Previous
              </Button>
              <span className="flex items-center px-3 text-sm text-muted-foreground">
                Page {page + 1} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => fetchProducts(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
