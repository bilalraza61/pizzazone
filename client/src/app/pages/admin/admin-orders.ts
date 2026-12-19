import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { DateTimePipe, PricePipe, StatusClassPipe } from '../../core/format.pipes';
import { orderItemOptions } from '../../core/pizza-options.service';
import { DELIVERY_FEE, FALLBACK_PIZZA_IMG, ORDER_STATUSES, itemCount, itemCountLabel, itemPrice, orderNumber, orderStatus, orderTotal, paymentLabel } from '../../core/helpers';
import { Order, OrderStatus } from '../../core/models';
import { downloadCsv } from '../../core/csv';
import { ordersToCsv } from '../../core/order-export';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-admin-orders',
  imports: [FormsModule, Icon, PricePipe, DateTimePipe, StatusClassPipe],
  templateUrl: './admin-orders.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'selected.set(null)' },
})
export class AdminOrders {
  /** Optional ?status= from the dashboard's "Pending Orders" shortcut */
  readonly status = input<string>();

  private api = inject(ApiService);
  private toast = inject(ToastService);

  protected readonly tabs = ['All', ...ORDER_STATUSES];
  protected readonly statuses = ORDER_STATUSES;
  protected readonly fallbackImg = FALLBACK_PIZZA_IMG;
  protected readonly orderStatus = orderStatus;
  protected readonly orderTotal = orderTotal;
  protected readonly paymentLabel = paymentLabel;
  protected readonly orderNumber = orderNumber;
  protected readonly itemPrice = itemPrice;
  protected readonly itemCount = itemCount;
  protected readonly itemCountLabel = itemCountLabel;
  protected readonly orderItemOptions = orderItemOptions;
  protected readonly defaultDeliveryFee = DELIVERY_FEE;

  protected orders = signal<Order[]>([]);
  protected loading = signal(true);
  protected selectedStatus = signal('All');
  protected search = signal('');
  protected selected = signal<Order | null>(null);

  protected filtered = computed(() => {
    const term = this.search().toLowerCase();
    return this.orders().filter((o) =>
      [o.orderNumber || o._id, o.customer?.name || o.deliveryAddress?.name, o.customer?.phone || o.deliveryAddress?.phone]
        .some((v) => (v || '').toLowerCase().includes(term)),
    );
  });

  private requestId = 0;

  constructor() {
    // Pick up ?status= once on load
    effect(() => {
      const s = this.status();
      if (s && this.tabs.includes(s as OrderStatus)) this.selectedStatus.set(s);
    });
    // Re-fetch when the status tab changes
    effect(() => {
      this.selectedStatus();
      this.fetch();
    });
  }

  /** Download exactly the orders on screen (current status tab + search) as CSV, savings included */
  exportCsv() {
    const rows = this.filtered();
    if (!rows.length) return;
    const status = this.selectedStatus() === 'All' ? 'all' : this.selectedStatus().toLowerCase().replace(/\s+/g, '-');
    const d = new Date();
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    downloadCsv(`pizzazone-orders-${status}-${day}.csv`, ordersToCsv(rows));
    this.toast.success(`Exported ${rows.length} order${rows.length === 1 ? '' : 's'}`);
  }

  async fetch() {
    const id = ++this.requestId;
    const s = this.selectedStatus();
    this.loading.set(true);
    try {
      const res = await this.api.orders.adminAll(s !== 'All' ? { status: s } : {});
      if (id === this.requestId) this.orders.set(res.data || []);
    } catch {
      if (id === this.requestId) this.toast.error("Couldn't load orders");
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  async changeStatus(orderId: string, status: OrderStatus) {
    try {
      await this.api.orders.updateStatus(orderId, status);
      this.toast.success(`Status: ${status}`);
      this.orders.update((prev) => prev.map((o) => (o._id === orderId ? { ...o, status } : o)));
      this.selected.update((o) => (o && o._id === orderId ? { ...o, status } : o));
    } catch (err) {
      this.toast.error((err as Error).message || 'Update failed');
    }
  }

  itemsSummary(o: Order) {
    const names = o.items.slice(0, 2).map((i) => `${i.name} (×${i.quantity})`).join(', ');
    return o.items.length > 2 ? names + '...' : names;
  }
}
