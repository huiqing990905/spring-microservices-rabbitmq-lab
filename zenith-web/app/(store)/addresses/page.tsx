"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { addressApi, Address } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Loader2, Plus, Pencil, Trash2, MapPin, Star, LocateFixed, Navigation } from "lucide-react";

const AddressMap = dynamic(() => import("@/components/store/address-map"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-slate-100 rounded-lg animate-pulse" />,
});

const emptyForm = {
  name: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "",
  isDefault: false,
  latitude: null as number | null,
  longitude: null as number | null,
};

async function reverseGeocode(lat: number, lng: number) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`,
    { headers: { "Accept-Language": "en" } }
  );
  const data = await res.json();
  const a = data.address || {};
  return {
    street: [a.house_number, a.road].filter(Boolean).join(" ") || data.display_name?.split(",")[0] || "",
    city: a.city || a.town || a.village || a.municipality || "",
    state: a.state || a.province || a.region || "",
    zipCode: a.postcode || "",
    country: a.country || "",
  };
}

export default function AddressesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [showMap, setShowMap] = useState<Address | null>(null);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchAddresses();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchAddresses = async () => {
    try {
      const res = await addressApi.list();
      if (res.data.success) setAddresses(res.data.data);
    } catch {
      toast.error("Failed to load addresses");
    } finally {
      setLoading(false);
    }
  };

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowDialog(true);
  };

  const openEdit = (addr: Address) => {
    setEditing(addr);
    setForm({
      name: addr.name,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      zipCode: addr.zipCode,
      country: addr.country,
      isDefault: addr.isDefault,
      latitude: addr.latitude,
      longitude: addr.longitude,
    });
    setShowDialog(true);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const geo = await reverseGeocode(latitude, longitude);
          setForm((prev) => ({
            ...prev,
            street: geo.street || prev.street,
            city: geo.city || prev.city,
            state: geo.state || prev.state,
            zipCode: geo.zipCode || prev.zipCode,
            country: geo.country || prev.country,
            latitude,
            longitude,
          }));
          toast.success("Location detected");
        } catch {
          toast.error("Could not resolve address from location");
          setForm((prev) => ({ ...prev, latitude, longitude }));
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          toast.error("Location permission denied");
        } else {
          toast.error("Could not get your location");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSave = async () => {
    if (!form.name || !form.phone || !form.street || !form.city || !form.state || !form.zipCode || !form.country) {
      toast.error("Please fill in all fields");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const res = await addressApi.update(editing.id, form);
        if (res.data.success) toast.success("Address updated");
        else toast.error(res.data.message);
      } else {
        const res = await addressApi.create(form);
        if (res.data.success) toast.success("Address added");
        else toast.error(res.data.message);
      }
      setShowDialog(false);
      fetchAddresses();
    } catch {
      toast.error("Failed to save address");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await addressApi.delete(id);
      if (res.data.success) {
        toast.success("Address deleted");
        fetchAddresses();
      }
    } catch {
      toast.error("Failed to delete");
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      const res = await addressApi.setDefault(id);
      if (res.data.success) {
        toast.success("Default address set");
        fetchAddresses();
      }
    } catch {
      toast.error("Failed to set default");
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
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Addresses</h1>
        <Button onClick={openNew} disabled={addresses.length >= 10}>
          <Plus className="mr-2 h-4 w-4" /> Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <div className="text-center py-16">
          <MapPin className="mx-auto h-16 w-16 text-muted-foreground/50" />
          <p className="mt-4 text-lg text-muted-foreground">No addresses yet</p>
          <Button className="mt-4" onClick={openNew}>Add your first address</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {addresses.map((addr) => (
            <Card key={addr.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold">{addr.name}</span>
                      <span className="text-sm text-muted-foreground">{addr.phone}</span>
                      {addr.isDefault && (
                        <Badge variant="default" className="text-[10px] px-1.5 py-0">
                          Default
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {addr.street}, {addr.city}, {addr.state} {addr.zipCode}
                    </p>
                    <p className="text-sm text-muted-foreground">{addr.country}</p>
                    {addr.latitude && addr.longitude && (
                      <button
                        className="text-xs text-primary hover:underline mt-1 flex items-center gap-1"
                        onClick={() => setShowMap(showMap?.id === addr.id ? null : addr)}
                      >
                        <Navigation className="h-3 w-3" />
                        {showMap?.id === addr.id ? "Hide map" : "Show on map"}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-4">
                    {!addr.isDefault && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" title="Set as default" onClick={() => handleSetDefault(addr.id)}>
                        <Star className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(addr)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(addr.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {showMap?.id === addr.id && addr.latitude && addr.longitude && (
                  <div className="mt-3 h-48 rounded-lg overflow-hidden border">
                    <AddressMap lat={addr.latitude} lng={addr.longitude} />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Address" : "New Address"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* GPS Button */}
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleUseMyLocation}
              disabled={locating}
            >
              {locating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <LocateFixed className="mr-2 h-4 w-4" />
              )}
              {locating ? "Detecting location..." : "Use My Location"}
            </Button>

            {form.latitude && form.longitude && (
              <div className="h-40 rounded-lg overflow-hidden border">
                <AddressMap lat={form.latitude} lng={form.longitude} />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 234 567 8900" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Street Address</Label>
              <Input value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} placeholder="123 Main St, Apt 4" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>City</Label>
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>State / Province</Label>
                <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Zip Code</Label>
                <Input value={form.zipCode} onChange={(e) => setForm({ ...form, zipCode: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Country</Label>
                <Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="United States" />
              </div>
            </div>

            {form.latitude && form.longitude && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Navigation className="h-3 w-3" />
                GPS: {form.latitude.toFixed(6)}, {form.longitude.toFixed(6)}
              </p>
            )}

            <div className="flex items-center gap-2">
              <Checkbox
                id="isDefault"
                checked={form.isDefault}
                onCheckedChange={(v) => setForm({ ...form, isDefault: v === true })}
              />
              <Label htmlFor="isDefault" className="text-sm font-normal">Set as default address</Label>
            </div>
            <Button onClick={handleSave} className="w-full" disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editing ? "Update" : "Add"} Address
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
