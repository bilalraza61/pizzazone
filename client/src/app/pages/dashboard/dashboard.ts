import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { PizzaOptionsService, orderItemOptions } from '../../core/pizza-options.service';
import { ToastService } from '../../core/toast.service';
import { DateTimePipe, PricePipe, StatusClassPipe } from '../../core/format.pipes';
import { FALLBACK_PIZZA_IMG, initial, itemPrice, orderNumber, orderStatus, orderTotal } from '../../core/helpers';
import { Order } from '../../core/models';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, Icon, PricePipe, DateTimePipe, StatusClassPipe],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  private api = inject(ApiService);
  private cart = inject(CartService);
  private toast = inject(ToastService);
  private router = inject(Router);
  protected auth = inject(AuthService);

  protected activeTab = signal<'orders' | 'profile'>('orders');
  protected orders = signal<Order[]>([]);
  protected loadingOrders = signal(true);
  protected savingProfile = signal(false);
  protected profileForm = { name: this.auth.user()?.name || '', phone: this.auth.user()?.phone || '' };

  protected readonly fallbackImg = FALLBACK_PIZZA_IMG;
  protected readonly orderStatus = orderStatus;
  protected readonly orderTotal = orderTotal;
  protected readonly orderNumber = orderNumber;
  protected readonly itemPrice = itemPrice;
  protected readonly orderItemOptions = orderItemOptions;
  private options = inject(PizzaOptionsService);
  /** Current free-delivery threshold (0 = no offer, or delivery is free for everyone) */
  protected freeDeliveryMin = computed(() => (this.options.deliveryFee() > 0 ? this.options.freeDeliveryMin() : 0));
  protected readonly initial = initial;

  protected memberSince = computed(() => new Date(this.auth.user()?.createdAt || Date.now()).getFullYear());
  protected totalSpent = computed(() => this.orders().reduce((sum, o) => sum + orderTotal(o), 0));
  protected freeOrders = computed(() => this.orders().filter((o) => (o.deliverySavings || 0) > 0).length);
  protected totalSaved = computed(() => Math.round(this.orders().reduce((sum, o) => sum + (o.deliverySavings || 0), 0) * 100) / 100);
  protected activeCount = computed(
    () => this.orders().filter((o) => !['Delivered', 'Cancelled'].includes(orderStatus(o))).length,
  );

  constructor() {
    this.fetchOrders();
  }

  async fetchOrders() {
    this.loadingOrders.set(true);
    try {
      const res = await this.api.orders.myOrders();
      this.orders.set(res.data || []);
    } catch {
      this.toast.error("Couldn't load orders");
    } finally {
      this.loadingOrders.set(false);
    }
  }

  async saveProfile() {
    if (!this.profileForm.name.trim()) {
      this.toast.error('Name is required');
      return;
    }
    this.savingProfile.set(true);
    try {
      const res = await this.api.users.updateMe(this.profileForm);
      this.auth.updateUser(res.data);
      this.toast.success('Profile saved');
    } catch (err) {
      this.toast.error((err as Error).message || 'Save failed');
    } finally {
      this.savingProfile.set(false);
    }
  }

  reorder(order: Order) {
    let count = 0;
    for (const item of order.items) {
      const pizzaId = typeof item.pizza === 'object' ? item.pizza?._id : item.pizza;
      // Same size, crust and toppings as before; the server re-prices at checkout
      const sel = this.options.selectionFromOrderItem(item);
      const basePrice = item.basePrice ?? itemPrice(item);
      this.cart.addItem(
        {
          _id: pizzaId || item.pizzaId || item._id || '',
          name: item.name,
          image: item.image || FALLBACK_PIZZA_IMG,
          basePrice,
          price: this.options.unitPrice(basePrice, sel),
          ...sel,
        },
        item.quantity,
      );
      count += item.quantity;
    }
    this.toast.success(`Added ${count} to cart`);
    this.router.navigateByUrl('/cart');
  }
}
