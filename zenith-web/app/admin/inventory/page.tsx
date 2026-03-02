"use client";

import { useEffect, useState } from "react";
import { productApi, inventoryApi, Product, Inventory } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Plus, AlertTriangle, Search, PackagePlus, Settings2 } from "lucide-react";

interface InventoryRow {
  product: Product;
  inventory: Inventory | null;
}

export default function AdminInventoryPage() {
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [filteredRows, setFilteredRows] = useState<InventoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "in_stock" | "low" | "no_stock">("all");

  // Init dialog
  const [showInitDialog, setShowInitDialog] = useState(false);
  const [initProductId, setInitProductId] = useState("");
  const [initQuantity, setInitQuantity] = useState("");
  const [saving, setSaving] = useState(false);

  // Restock dialog
  const [showRestockDialog, setShowRestockDialog] = useState(false);
  const [restockRow, setRestockRow] = useState<InventoryRow | null>(null);
  const [restockQuantity, setRestockQuantity] = useState("");

  // Adjust dialog
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [adjustRow, setAdjustRow] = useState<InventoryRow | null>(null);
  const [adjustQuantity, setAdjustQuantity] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const prodRes = await productApi.list(0, 100);
      if (!prodRes.data.success) return;

      const products = prodRes.data.data.content;
      const inventoryRows: InventoryRow[] = await Promise.all(
        products.map(async (product) => {
          try {
            const invRes = await inventoryApi.get(product.id);
            return { product, inventory: invRes.data.success ? invRes.data.data : null };
          } catch {
            return { product, inventory: null };
          }
        })
      );
      setRows(inventoryRows);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    let result = rows;
    if (searchKeyword.trim()) {
      const kw = searchKeyword.toLowerCase();
      result = result.filter((r) => r.product.name.toLowerCase().includes(kw));
    }
    if (statusFilter === "no_stock") {
      result = result.filter((r) => !r.inventory);
    } else if (statusFilter === "low") {
      result = result.filter((r) => r.inventory && r.inventory.availableStock < 10);
    } else if (statusFilter === "in_stock") {
      result = result.filter((r) => r.inventory && r.inventory.availableStock >= 10);
    }
    setFilteredRows(result);
  }, [rows, searchKeyword, statusFilter]);

  // Stats
  const totalProducts = rows.length;
  const noStock = rows.filter((r) => !r.inventory).length;
  const lowStock = rows.filter((r) => r.inventory && r.inventory.availableStock < 10).length;
  const healthy = rows.filter((r) => r.inventory && r.inventory.availableStock >= 10).length;

  const handleInit = async () => {
    setSaving(true);
    try {
      const res = await inventoryApi.init(parseInt(initProductId), parseInt(initQuantity));
      if (res.data.success) {
        toast.success("Stock initialized");
        setShowInitDialog(false);
        setInitProductId("");
        setInitQuantity("");
        fetchData();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to initialize stock");
    } finally {
      setSaving(false);
    }
  };

  const openRestock = (row: InventoryRow) => {
    setRestockRow(row);
    setRestockQuantity("");
    setShowRestockDialog(true);
  };

  const handleRestock = async () => {
    if (!restockRow?.inventory) return;
    setSaving(true);
    try {
      const res = await inventoryApi.restock(restockRow.product.id, parseInt(restockQuantity));
      if (res.data.success) {
        toast.success(`Restocked +${restockQuantity} for ${restockRow.product.name}`);
        setShowRestockDialog(false);
        fetchData();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to restock");
    } finally {
      setSaving(false);
    }
  };

  const openAdjust = (row: InventoryRow) => {
    setAdjustRow(row);
    setAdjustQuantity(String(row.inventory?.stock ?? 0));
    setShowAdjustDialog(true);
  };

  const handleAdjust = async () => {
    if (!adjustRow?.inventory) return;
    if (!confirm(`Set ${adjustRow.product.name} stock to ${adjustQuantity}? This will also reset reserved to 0.`)) return;
    setSaving(true);
    try {
      const res = await inventoryApi.adjust(adjustRow.product.id, parseInt(adjustQuantity));
      if (res.data.success) {
        toast.success(`Stock adjusted to ${adjustQuantity}`);
        setShowAdjustDialog(false);
        fetchData();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to adjust stock");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Inventory</h1>
        <Dialog open={showInitDialog} onOpenChange={setShowInitDialog}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Init Stock</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Initialize Stock</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Product (without stock)</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                  value={initProductId}
                  onChange={(e) => setInitProductId(e.target.value)}
                >
                  <option value="">Select product</option>
                  {rows.filter((r) => !r.inventory).map((r) => (
                    <option key={r.product.id} value={r.product.id}>
                      {r.product.name} (ID: {r.product.id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Initial Quantity</Label>
                <Input type="number" value={initQuantity} onChange={(e) => setInitQuantity(e.target.value)} />
              </div>
              <Button className="w-full" onClick={handleInit} disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Initialize
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter("all")}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{totalProducts}</p>
            <p className="text-xs text-muted-foreground">Total Products</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter("in_stock")}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{healthy}</p>
            <p className="text-xs text-muted-foreground">In Stock</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter("low")}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-600">{lowStock}</p>
            <p className="text-xs text-muted-foreground">Low Stock</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter("no_stock")}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{noStock}</p>
            <p className="text-xs text-muted-foreground">No Stock</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex gap-3 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Search products..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">ID</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Total Stock</TableHead>
                <TableHead className="text-right">Reserved</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead>Status</TableHead>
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
              ) : filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No products found
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.map((row) => {
                  const inv = row.inventory;
                  const isLow = inv && inv.availableStock > 0 && inv.availableStock < 10;
                  const isOut = inv && inv.availableStock <= 0;
                  return (
                    <TableRow key={row.product.id}>
                      <TableCell className="font-mono text-sm">{row.product.id}</TableCell>
                      <TableCell className="font-medium">{row.product.name}</TableCell>
                      <TableCell className="text-right font-medium">{inv ? inv.stock : "—"}</TableCell>
                      <TableCell className="text-right">
                        {inv ? (
                          inv.reserved > 0 ? (
                            <span className="text-yellow-600 font-medium">{inv.reserved}</span>
                          ) : "0"
                        ) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {inv ? (
                          <span className={isOut ? "text-red-600" : isLow ? "text-yellow-600" : ""}>
                            {inv.availableStock}
                          </span>
                        ) : "—"}
                      </TableCell>
                      <TableCell>
                        {!inv ? (
                          <Badge variant="outline">No Stock</Badge>
                        ) : isOut ? (
                          <Badge variant="destructive">Out of Stock</Badge>
                        ) : isLow ? (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="h-3 w-3" /> Low
                          </Badge>
                        ) : (
                          <Badge variant="default">In Stock</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {inv ? (
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={() => openRestock(row)}>
                              <PackagePlus className="h-3.5 w-3.5" /> Restock
                            </Button>
                            <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={() => openAdjust(row)}>
                              <Settings2 className="h-3.5 w-3.5" /> Adjust
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Init stock first</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Restock dialog */}
      <Dialog open={showRestockDialog} onOpenChange={setShowRestockDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Restock: {restockRow?.product.name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Current stock: <span className="font-medium text-foreground">{restockRow?.inventory?.stock}</span>
              {" · "}Available: <span className="font-medium text-foreground">{restockRow?.inventory?.availableStock}</span>
            </div>
            <div className="space-y-2">
              <Label>Add Quantity</Label>
              <Input type="number" min="1" value={restockQuantity} onChange={(e) => setRestockQuantity(e.target.value)} placeholder="How many to add?" />
            </div>
            {restockQuantity && parseInt(restockQuantity) > 0 && (
              <p className="text-sm text-muted-foreground">
                New stock: {(restockRow?.inventory?.stock ?? 0) + parseInt(restockQuantity)}
              </p>
            )}
            <Button className="w-full" onClick={handleRestock} disabled={saving || !restockQuantity}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PackagePlus className="mr-2 h-4 w-4" />}
              Restock +{restockQuantity || 0}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Adjust dialog */}
      <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adjust Stock: {adjustRow?.product.name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Current stock: <span className="font-medium text-foreground">{adjustRow?.inventory?.stock}</span>
              {" · "}Reserved: <span className="font-medium text-foreground">{adjustRow?.inventory?.reserved}</span>
            </div>
            <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-3 text-sm text-yellow-800">
              This will set the total stock to the specified amount and reset reserved to 0. Use with caution.
            </div>
            <div className="space-y-2">
              <Label>New Total Stock</Label>
              <Input type="number" min="0" value={adjustQuantity} onChange={(e) => setAdjustQuantity(e.target.value)} />
            </div>
            <Button className="w-full" variant="destructive" onClick={handleAdjust} disabled={saving || !adjustQuantity}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Settings2 className="mr-2 h-4 w-4" />}
              Confirm Adjustment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
