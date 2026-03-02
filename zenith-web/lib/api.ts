import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (typeof window !== "undefined") {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
      if (error.response?.status === 403) {
        window.location.href = "/";
      }
    }
    return Promise.reject(error);
  }
);

export interface ApiResult<T> {
  code: number;
  message: string;
  data: T;
  success: boolean;
}

// Auth
export interface AuthResponse {
  userId: number;
  username: string;
  role: string;
  token: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  role: string;
  createdAt: string;
}

export const authApi = {
  login: (username: string, password: string) =>
    api.post<ApiResult<AuthResponse>>("/auth/login", { username, password }),
  register: (username: string, password: string, email: string) =>
    api.post<ApiResult<AuthResponse>>("/auth/register", { username, password, email }),
  getMe: () =>
    api.get<ApiResult<UserProfile>>("/auth/me"),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put<ApiResult<void>>("/auth/me/password", { currentPassword, newPassword }),
  updateEmail: (email: string) =>
    api.put<ApiResult<void>>("/auth/me/email", { email }),
};

// Products
export interface Category {
  id: number;
  name: string;
  description: string;
  active: boolean;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  category: Category;
  active: boolean;
  createdAt: string;
}

export interface PageResult<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export const productApi = {
  list: (page = 0, size = 12) =>
    api.get<ApiResult<PageResult<Product>>>(`/products?page=${page}&size=${size}`),
  getById: (id: number) =>
    api.get<ApiResult<Product>>(`/products/${id}`),
  search: (keyword: string, page = 0, size = 12) =>
    api.get<ApiResult<PageResult<Product>>>(`/products/search?keyword=${keyword}&page=${page}&size=${size}`),
  advancedSearch: (params: {
    keyword?: string; categoryId?: number;
    minPrice?: number; maxPrice?: number;
    sort?: string; page?: number; size?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.keyword) q.set("keyword", params.keyword);
    if (params.categoryId) q.set("categoryId", String(params.categoryId));
    if (params.minPrice != null) q.set("minPrice", String(params.minPrice));
    if (params.maxPrice != null) q.set("maxPrice", String(params.maxPrice));
    if (params.sort) q.set("sort", params.sort);
    q.set("page", String(params.page ?? 0));
    q.set("size", String(params.size ?? 12));
    return api.get<ApiResult<PageResult<Product>>>(`/products/search/advanced?${q.toString()}`);
  },
  byCategory: (categoryId: number, page = 0, size = 12) =>
    api.get<ApiResult<PageResult<Product>>>(`/products/category/${categoryId}?page=${page}&size=${size}`),
  create: (data: { name: string; description: string; price: number; categoryId: number; imageUrl?: string | null }) =>
    api.post<ApiResult<Product>>("/products", data),
  update: (id: number, data: { name: string; description: string; price: number; categoryId: number; imageUrl?: string | null }) =>
    api.put<ApiResult<Product>>(`/products/${id}`, data),
  delete: (id: number) =>
    api.delete<ApiResult<void>>(`/products/${id}`),
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post<ApiResult<string>>("/products/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getCategories: () =>
    api.get<ApiResult<Category[]>>("/products/categories"),
  createCategory: (data: { name: string; description: string }) =>
    api.post<ApiResult<Category>>("/products/categories", data),
  updateCategory: (id: number, data: { name: string; description: string }) =>
    api.put<ApiResult<Category>>(`/products/categories/${id}`, data),
  deleteCategory: (id: number) =>
    api.delete<ApiResult<void>>(`/products/categories/${id}`),
};

// Reviews
export interface Review {
  id: number;
  productId: number;
  userId: number;
  username: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
}

export const reviewApi = {
  list: (productId: number, page = 0, size = 10) =>
    api.get<ApiResult<PageResult<Review>>>(`/products/${productId}/reviews?page=${page}&size=${size}`),
  stats: (productId: number) =>
    api.get<ApiResult<ReviewStats>>(`/products/${productId}/reviews/stats`),
  create: (productId: number, data: { rating: number; comment: string }) =>
    api.post<ApiResult<Review>>(`/products/${productId}/reviews`, data),
  delete: (productId: number, reviewId: number) =>
    api.delete<ApiResult<void>>(`/products/${productId}/reviews/${reviewId}`),
};

// Cart
export interface CartItem {
  productId: number;
  productName: string;
  price: string;
  quantity: number;
}

export const cartApi = {
  get: () => api.get<ApiResult<CartItem[]>>("/cart"),
  add: (item: { productId: number; quantity: number; productName: string; price: string }) =>
    api.post<ApiResult<void>>("/cart", item),
  remove: (productId: number) =>
    api.delete<ApiResult<void>>(`/cart/${productId}`),
  clear: () => api.delete<ApiResult<void>>("/cart"),
};

// Orders
export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  userId: number;
  totalAmount: number;
  status: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export const orderApi = {
  create: (items: { productId: number; productName: string; price: number; quantity: number }[]) =>
    api.post<ApiResult<Order>>("/orders", { items }),
  getById: (id: number) =>
    api.get<ApiResult<Order>>(`/orders/${id}`),
  list: (page = 0, size = 10) =>
    api.get<ApiResult<PageResult<Order>>>(`/orders?page=${page}&size=${size}`),
  cancel: (id: number) =>
    api.post<ApiResult<Order>>(`/orders/${id}/cancel`),
  adminAll: (page = 0, size = 20) =>
    api.get<ApiResult<PageResult<Order>>>(`/orders/admin/all?page=${page}&size=${size}&sort=createdAt,desc`),
  adminByStatus: (status: string, page = 0, size = 20) =>
    api.get<ApiResult<PageResult<Order>>>(`/orders/admin/status/${status}?page=${page}&size=${size}&sort=createdAt,desc`),
  updateStatus: (id: number, status: string) =>
    api.put<ApiResult<Order>>(`/orders/admin/${id}/status`, { status }),
};

// Payments
export interface Payment {
  id: number;
  orderId: number;
  userId: number;
  amount: number;
  status: string;
  transactionId: string;
  createdAt: string;
}

export const paymentApi = {
  pay: (orderId: number, userId: number, amount: number) =>
    api.post<ApiResult<Payment>>("/payments", { orderId, userId, amount }),
  getByOrderId: (orderId: number) =>
    api.get<ApiResult<Payment>>(`/payments/order/${orderId}`),
};

// Inventory
export interface Inventory {
  id: number;
  productId: number;
  stock: number;
  reserved: number;
  version: number;
  availableStock: number;
}

export const inventoryApi = {
  get: (productId: number) =>
    api.get<ApiResult<Inventory>>(`/inventory/${productId}`),
  init: (productId: number, quantity: number) =>
    api.post<ApiResult<Inventory>>("/inventory/init", { productId, quantity }),
  restock: (productId: number, quantity: number) =>
    api.post<ApiResult<Inventory>>("/inventory/restock", { productId, quantity }),
  adjust: (productId: number, quantity: number) =>
    api.post<ApiResult<Inventory>>("/inventory/adjust", { productId, quantity }),
};

// Wishlist
export interface WishlistItem {
  id: number;
  userId: number;
  productId: number;
  createdAt: string;
}

export const wishlistApi = {
  list: () =>
    api.get<ApiResult<WishlistItem[]>>("/auth/wishlist"),
  check: (productId: number) =>
    api.get<ApiResult<boolean>>(`/auth/wishlist/check/${productId}`),
  add: (productId: number) =>
    api.post<ApiResult<WishlistItem>>(`/auth/wishlist/${productId}`),
  remove: (productId: number) =>
    api.delete<ApiResult<void>>(`/auth/wishlist/${productId}`),
};

// Addresses
export interface Address {
  id: number;
  userId: number;
  name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
  latitude: number | null;
  longitude: number | null;
}

export const addressApi = {
  list: () =>
    api.get<ApiResult<Address[]>>("/auth/addresses"),
  create: (data: Omit<Address, "id" | "userId">) =>
    api.post<ApiResult<Address>>("/auth/addresses", data),
  update: (id: number, data: Omit<Address, "id" | "userId">) =>
    api.put<ApiResult<Address>>(`/auth/addresses/${id}`, data),
  delete: (id: number) =>
    api.delete<ApiResult<void>>(`/auth/addresses/${id}`),
  setDefault: (id: number) =>
    api.put<ApiResult<Address>>(`/auth/addresses/${id}/default`),
};

// Admin - User Management
export interface UserDTO {
  id: number;
  username: string;
  email: string;
  role: string;
  createdAt: string;
}

export const adminUserApi = {
  list: (page = 0, size = 20, filters?: { keyword?: string; role?: "ADMIN" | "USER" }) => {
    const q = new URLSearchParams();
    q.set("page", String(page));
    q.set("size", String(size));
    if (filters?.keyword?.trim()) {
      q.set("keyword", filters.keyword.trim());
    }
    if (filters?.role) {
      q.set("role", filters.role);
    }
    return api.get<ApiResult<PageResult<UserDTO>>>(`/admin/users?${q.toString()}`);
  },
  updateUser: (userId: number, data: { username: string; email: string }) =>
    api.put<ApiResult<UserDTO>>(`/admin/users/${userId}`, data),
  updateRole: (userId: number, role: string) =>
    api.put<ApiResult<UserDTO>>(`/admin/users/${userId}/role`, { role }),
};

export default api;
