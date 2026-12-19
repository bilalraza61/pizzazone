import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';
import { DateTimePipe, PricePipe, StatusClassPipe } from '../../core/format.pipes';
import { DELIVERY_FEE, FALLBACK_PIZZA_IMG, itemPrice, orderNumber, orderStatus, orderTotal } from '../../core/helpers';
import { Order } from '../../core/models';
import { orderItemOptions } from '../../core/pizza-options.service';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-order-confirmation',
  imports: [RouterLink, Icon, PricePipe, DateTimePipe, StatusClassPipe],
  templateUrl: './order-confirmation.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderConfirmationPage {
  /** Route param :id (bound via withComponentInputBinding) */
  readonly id = input.required<string>();
  /** ?session_id=… — present when Stripe sends the customer back after paying */
  readonly sessionId = input<string | undefined>(undefined, { alias: 'session_id' });

  private api = inject(ApiService);
  private cart = inject(CartService);
  private toast = inject(ToastService);

  protected order = signal<Order | null>(null);
  protected loading = signal(true);
  protected error = signal<string | null>(null);

  protected readonly steps = ['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered'];
  protected readonly fallbackImg = FALLBACK_PIZZA_IMG;
  protected readonly itemPrice = itemPrice;
  protected readonly orderItemOptions = orderItemOptions;

  protected status = computed(() => (this.order() ? orderStatus(this.order()!) : 'Pending'));
  protected total = computed(() => (this.order() ? orderTotal(this.order()!) : 0));
  protected number = computed(() => (this.order() ? orderNumber(this.order()!) : ''));
  protected stepIdx = computed(() => this.steps.indexOf(this.status()));
  protected deliveryFee = computed(() => this.order()?.deliveryFee ?? DELIVERY_FEE);
  protected savings = computed(() => this.order()?.deliverySavings ?? 0);
  protected isCard = computed(() => this.order()?.paymentMethod === 'card');
  protected isPaid = computed(() => this.order()?.paymentStatus === 'paid');
  protected awaitingPayment = computed(() => this.isCard() && this.order()?.paymentStatus === 'unpaid');
  protected subtotal = computed(() => this.order()?.subtotal || this.total() - this.deliveryFee());

  constructor() {
    effect(() => {
      const id = this.id();
      const fromStripe = Boolean(this.sessionId());
      this.loading.set(true);
      // After Stripe, ask the server to confirm the payment with Stripe (never trust the URL alone)
      (fromStripe ? this.api.payments.verify(id) : this.api.orders.getById(id))
        .then((res) => {
          this.order.set(res.data);
          if (fromStripe && res.data.paymentStatus === 'paid') {
            this.cart.clearCart();
            this.toast.success('Payment received 🎉');
          }
        })
        .catch((err: Error) => this.error.set(err.message))
        .finally(() => this.loading.set(false));
    });
  }
}
