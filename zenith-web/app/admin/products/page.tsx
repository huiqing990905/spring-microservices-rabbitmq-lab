"use client";

import { useEffect, useState } from "react";
import { productApi, inventoryApi, Product, Category, Inventory } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Loader2, Pencil, Trash2, Search, Upload, ImageIcon, X } from "lucide-react";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [stockMap, setStockMap] = useState<Record<number, Inventory>>({});

  // Filters
  const [searchKeyword, setSearchKeyword] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  // Product form (create + edit)
  const [showProductDialog, setShowProductDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({ name: "", description: "", price: "", categoryId: "", imageUrl: "" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Category form (create + edit)
  const [showCatDialog, setShowCatDialog] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catForm, setCatForm] = useState({ name: "", description: "" });

  const fetchProducts = async (p = 0) => {
    setLoading(true);
    try {
      let res;
      if (searchKeyword.trim()) {
        res = await productApi.search(searchKeyword, p, 10);
      } else if (filterCategory && filterCategory !== "all") {
        res = await productApi.byCategory(parseInt(filterCategory), p, 10);
      } else {
        res = await productApi.list(p, 10);
      }
      if (res.data.success) {
        const prods = res.data.data.content;
        setProducts(prods);
        setTotalPages(res.data.data.totalPages);
        setPage(res.data.data.number);
        setTotalElements(res.data.data.totalElements);
        const map: Record<number, Inventory> = {};
        await Promise.all(prods.map(async (p) => {
          try {
            const invRes = await inventoryApi.get(p.id);
            if (invRes.data.success) map[p.id] = invRes.data.data;
          } catch { /* no inventory */ }
        }));
        setStockMap(map);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await productApi.getCategories();
      if (res.data.success) setCategories(res.data.data);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchProducts();
  }, []);

  useEffect(() => {
    fetchProducts(0);
  }, [filterCategory]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilterCategory("all");
    fetchProducts(0);
  };

  // ─── Product CRUD ───────────────────────────────────────

  const openNewProduct = () => {
    setEditingProduct(null);
    setProductForm({ name: "", description: "", price: "", categoryId: "", imageUrl: "" });
    setShowProductDialog(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      categoryId: String(p.category?.id || ""),
      imageUrl: p.imageUrl || "",
    });
    setShowProductDialog(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await productApi.uploadImage(file);
      if (res.data.success) {
        setProductForm((prev) => ({ ...prev, imageUrl: res.data.data }));
        toast.success("Image uploaded");
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async () => {
    setSaving(true);
    try {
      const data = {
        name: productForm.name,
        description: productForm.description,
        price: parseFloat(productForm.price),
        categoryId: parseInt(productForm.categoryId),
        imageUrl: productForm.imageUrl || null,
      };
      const res = editingProduct
        ? await productApi.update(editingProduct.id, data)
        : await productApi.create(data);
      if (res.data.success) {
        toast.success(editingProduct ? "Product updated" : "Product created");
        setShowProductDialog(false);
        fetchProducts(page);
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try {
      const res = await productApi.delete(p.id);
      if (res.data.success) {
        toast.success("Product deleted");
        fetchProducts(page);
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to delete product");
    }
  };

  // ─── Category CRUD ──────────────────────────────────────

  const openNewCategory = () => {
    setEditingCat(null);
    setCatForm({ name: "", description: "" });
    setShowCatDialog(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatForm({ name: cat.name, description: cat.description || "" });
    setShowCatDialog(true);
  };

  const handleSaveCategory = async () => {
    try {
      const res = editingCat
        ? await productApi.updateCategory(editingCat.id, catForm)
        : await productApi.createCategory(catForm);
      if (res.data.success) {
        toast.success(editingCat ? "Category updated" : "Category created");
        setShowCatDialog(false);
        await fetchCategories();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to save category");
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    try {
      const res = await productApi.deleteCategory(cat.id);
      if (res.data.success) {
        toast.success("Category deleted");
        await fetchCategories();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to delete category");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="text-sm text-muted-foreground mt-1">{totalElements} products total</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={openNewCategory}>
            <Plus className="mr-2 h-4 w-4" /> Category
          </Button>
          <Button onClick={openNewProduct}>
            <Plus className="mr-2 h-4 w-4" /> Product
          </Button>
        </div>
      </div>

      {/* Categories */}
      <Card>
        <CardContent className="p-4">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Categories</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm">
                <span>{cat.name}</span>
                <button onClick={() => openEditCategory(cat)} className="ml-1 text-muted-foreground hover:text-foreground">
                  <Pencil className="h-3 w-3" />
                </button>
                <button onClick={() => handleDeleteCategory(cat)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {categories.length === 0 && <span className="text-sm text-muted-foreground">No categories yet</span>}
          </div>
        </CardContent>
      </Card>

      {/* Search & Filter */}
      <div className="flex gap-3 items-end">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Search products..."
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="secondary">Search</Button>
        </form>
        <Select value={filterCategory} onValueChange={(val) => { setSearchKeyword(""); setFilterCategory(val); }}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Products table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">ID</TableHead>
                <TableHead className="w-16">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No products</TableCell>
                </TableRow>
              ) : (
                products.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-sm">{p.id}</TableCell>
                    <TableCell>
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="h-10 w-10 rounded object-cover" />
                      ) : (
                        <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell><Badge variant="secondary">{p.category?.name}</Badge></TableCell>
                    <TableCell>${p.price.toFixed(2)}</TableCell>
                    <TableCell>
                      {stockMap[p.id] ? (
                        <span className={stockMap[p.id].availableStock < 10 ? "text-yellow-600 font-medium" : "text-sm"}>
                          {stockMap[p.id].availableStock}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">N/A</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.active ? "default" : "outline"}>
                        {p.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditProduct(p)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteProduct(p)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 p-4 border-t">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => fetchProducts(page - 1)}>Previous</Button>
            <span className="flex items-center text-sm text-muted-foreground">Page {page + 1} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => fetchProducts(page + 1)}>Next</Button>
          </div>
        )}
      </Card>

      {/* Category dialog */}
      <Dialog open={showCatDialog} onOpenChange={setShowCatDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingCat ? "Edit Category" : "New Category"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
            </div>
            <Button className="w-full" onClick={handleSaveCategory}>{editingCat ? "Update" : "Create"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Product dialog */}
      <Dialog open={showProductDialog} onOpenChange={setShowProductDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingProduct ? "Edit Product" : "New Product"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            {/* Image upload */}
            <div className="space-y-2">
              <Label>Image</Label>
              <div className="flex items-center gap-4">
                {productForm.imageUrl ? (
                  <div className="relative">
                    <img
                      src={productForm.imageUrl}
                      alt="Preview"
                      className="h-24 w-24 rounded-lg object-cover border"
                    />
                    <button
                      type="button"
                      className="absolute -top-2 -right-2 rounded-full bg-destructive text-destructive-foreground h-5 w-5 flex items-center justify-center"
                      onClick={() => setProductForm((prev) => ({ ...prev, imageUrl: "" }))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div className="h-24 w-24 rounded-lg border-2 border-dashed flex items-center justify-center text-muted-foreground">
                    <ImageIcon className="h-8 w-8" />
                  </div>
                )}
                <div className="flex-1">
                  <label className="cursor-pointer">
                    <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted transition-colors">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      {uploading ? "Uploading..." : "Upload Image"}
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                  </label>
                  <p className="text-xs text-muted-foreground mt-1">JPEG, PNG, WebP, GIF. Max 5MB.</p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                placeholder="Product description..."
              />
            </div>
            <div className="space-y-2">
              <Label>Price</Label>
              <Input type="number" step="0.01" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                value={productForm.categoryId}
                onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <Button className="w-full" onClick={handleSaveProduct} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editingProduct ? "Update Product" : "Create Product"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
