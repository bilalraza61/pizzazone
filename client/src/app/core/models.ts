export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  createdAt?: string;
  /** Admin customers list only: totals over confirmed orders */
  orderCount?: number;
  totalSpent?: number;
  deliverySavings?: number;
  /** Admin customers list only: 'google' = Google only, 'both' = password account linked to Google */
  signIn?: 'email' | 'google' | 'both';
}

export interface Pizza {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  rating: number;
  size?: string;
  isVeg?: boolean;
  isVegetarian?: boolean;
  isSpicy?: boolean;
  isPopular?: boolean;
  isAvailable?: boolean;
}

/** Customer's choices for one pizza (ids from the server's option list) */
export interface PizzaSelection {
  size: string;
  crust: string;
  toppings: string[];
  note: string;
}

export interface CartItem extends PizzaSelection {
  /** Unique per pizza + selection, so different customizations are separate cart lines */
  key: string;
  /** Pizza id */
  _id: string;
  name: string;
  image: string;
  /** Menu (Medium) price */
  basePrice: number;
  /** Unit price including size, crust and toppings */
  price: number;
  quantity: number;
  isVegetarian?: boolean;
}

export interface SizeOption { id: string; name: string; inches: number; priceDelta: number }
export interface CrustOption { id: string; name: string; priceDelta: number }
export interface ToppingOption { id: string; name: string; price: number; vegetarian: boolean; active?: boolean }
export interface PizzaOptions {
  sizes: SizeOption[];
  crusts: CrustOption[];
  toppings: ToppingOption[];
  defaults: { size: string; crust: string };
  maxNoteLength: number;
  /** USD; 0 = free delivery */
  deliveryFee: number;
  /** Subtotal (USD) that earns free delivery; 0 = no offer */
  freeDeliveryMin: number;
}

export interface OrderItem {
  _id?: string;
  pizza?: { _id: string } | string;
  pizzaId?: string;
  name: string;
  image?: string;
  size?: string;
  crust?: string;
  toppings?: string[];
  note?: string;
  basePrice?: number;
  price?: number;
  priceAtOrder?: number;
  quantity: number;
}

export interface DeliveryAddress {
  name: string;
  phone: string;
  address: string;
  city: string;
  instructions?: string;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Preparing' | 'Out for Delivery' | 'Delivered' | 'Cancelled';

export interface Order {
  _id: string;
  orderNumber?: string;
  customer?: { _id: string; name: string; email: string; phone?: string };
  items: OrderItem[];
  deliveryAddress?: DeliveryAddress;
  status?: OrderStatus;
  orderStatus?: OrderStatus;
  subtotal?: number;
  deliveryFee?: number;
  /** Fee waived by the free-delivery offer */
  deliverySavings?: number;
  total?: number;
  totalAmount?: number;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paidAt?: string;
  createdAt: string;
}

export type PaymentMethod = 'cash_on_delivery' | 'card';
export type PaymentStatus = 'unpaid' | 'paid' | 'expired';

export interface DashboardStats {
  totalOrders: number;
  totalCustomers: number;
  totalPizzas: number;
  totalRevenue: number;
  /** Delivery fees waived by the free-delivery offer, on the same orders as revenue */
  deliverySavings?: number;
  freeDeliveryOrders?: number;
  recentOrders: Order[];
}

/** Every API response is wrapped as { success, data, ... } */
export interface ApiResponse<T> {
  success: boolean;
  count?: number;
  message?: string;
  data: T;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}
