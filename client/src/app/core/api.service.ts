import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  ApiResponse, AuthResponse, DashboardStats, DeliveryAddress, Order, OrderStatus, Pizza, PizzaOptions, User,
} from './models';

type Params = Record<string, string | number | undefined>;

const toParams = (p: Params = {}) => {
  let params = new HttpParams();
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '') params = params.set(k, String(v));
  return params;
};

/** Thin promise-based wrapper over the Express REST API (proxied at /api). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  private get<T>(url: string, params?: Params) {
    return firstValueFrom(this.http.get<T>('/api' + url, { params: toParams(params) }));
  }
  private send<T>(method: 'post' | 'put' | 'patch' | 'delete', url: string, body?: unknown) {
    return firstValueFrom(this.http.request<T>(method, '/api' + url, { body }));
  }

  // ── Auth ──
  readonly auth = {
    register: (data: { name: string; email: string; phone?: string; password: string; confirmPassword: string }) =>
      this.send<AuthResponse>('post', '/auth/register', data),
    login: (data: { email: string; password: string }) => this.send<AuthResponse>('post', '/auth/login', data),
    me: () => this.get<ApiResponse<User>>('/auth/me'),
    googleConfig: () => this.get<ApiResponse<{ enabled: boolean; clientId: string | null }>>('/auth/google/config'),
    google: (credential: string) => this.send<AuthResponse>('post', '/auth/google', { credential }),
  };

  // ── Pizzas ──
  readonly pizzas = {
    getAll: (params?: Params) => this.get<ApiResponse<Pizza[]>>('/pizzas', params),
    getById: (id: string) => this.get<ApiResponse<Pizza>>(`/pizzas/${id}`),
    create: (data: Partial<Pizza>) => this.send<ApiResponse<Pizza>>('post', '/pizzas', data),
    update: (id: string, data: Partial<Pizza>) => this.send<ApiResponse<Pizza>>('put', `/pizzas/${id}`, data),
    delete: (id: string) => this.send<ApiResponse<unknown>>('delete', `/pizzas/${id}`),
  };

  // ── Pizza options (sizes, crusts, toppings) ──
  readonly pizzaOptions = {
    adminGet: () => this.get<ApiResponse<PizzaOptions>>('/pizzas/options/admin'),
    update: (body: {
      sizes?: { id: string; priceDelta: number }[];
      crusts?: { id: string; priceDelta: number }[];
      toppings?: { id: string; price: number; active: boolean }[];
      deliveryFee?: number;
      freeDeliveryMin?: number;
    }) => this.send<ApiResponse<PizzaOptions>>('put', '/pizzas/options', body),
  };

  // ── Orders ──
  readonly orders = {
    place: (data: { items: { pizzaId: string; quantity: number }[]; deliveryAddress: DeliveryAddress }) =>
      this.send<ApiResponse<Order>>('post', '/orders', data),
    myOrders: () => this.get<ApiResponse<Order[]>>('/orders/my-orders'),
    getById: (id: string) => this.get<ApiResponse<Order>>(`/orders/${id}`),
    adminAll: (params?: Params) => this.get<ApiResponse<Order[]>>('/orders/admin/all', params),
    updateStatus: (id: string, status: OrderStatus) =>
      this.send<ApiResponse<Order>>('patch', `/orders/admin/${id}/status`, { status }),
  };

  // ── Payments (Stripe Checkout, test mode) ──
  readonly payments = {
    config: () => this.get<ApiResponse<{ cardEnabled: boolean }>>('/payments/config'),
    checkout: (data: { items: { pizzaId: string; quantity: number }[]; deliveryAddress: DeliveryAddress }) =>
      this.send<ApiResponse<{ url: string; orderId: string }>>('post', '/payments/checkout', data),
    verify: (orderId: string) => this.get<ApiResponse<Order>>(`/payments/verify/${orderId}`),
    cancel: (orderId: string) => this.send<ApiResponse<Order>>('post', `/payments/cancel/${orderId}`),
  };

  // ── Users ──
  readonly users = {
    me: () => this.get<ApiResponse<User>>('/users/me'),
    updateMe: (data: { name: string; phone: string }) => this.send<ApiResponse<User>>('patch', '/users/me', data),
    dashboard: () => this.get<ApiResponse<DashboardStats>>('/users/admin/dashboard'),
    allUsers: () => this.get<ApiResponse<User[]>>('/users/admin/users'),
  };
}
