import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { PizzaOptionsService } from '../../core/pizza-options.service';
import { ToastService } from '../../core/toast.service';
import { PricePipe } from '../../core/format.pipes';
import { Icon } from '../../shared/icon';
import { FreeDeliveryProgress } from '../../shared/free-delivery-progress';
import { PaymentMethod } from '../../core/models';

type Field = 'name' | 'phone' | 'address' | 'city';

@Component({
  selector: 'app-checkout',
  imports: [FormsModule, RouterLink, Icon, PricePipe, FreeDeliveryProgress],
  templateUrl: './checkout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutPage {
  /** ?canceled=<orderId> — set by Stripe's cancel_url when the customer leaves the payment page */
  readonly canceled = input<string>();

  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);
  protected cart = inject(CartService);
  protected options = inject(PizzaOptionsService);

  private user = inject(AuthService).user();
  protected form = { name: this.user?.name || '', phone: this.user?.phone || '', address: '', city: '', instructions: '' };
  protected errors = signal<Partial<Record<Field, string>>>({});
  protected loading = signal(false);
  protected cardEnabled = signal(false);
  private redirecting = false;
  protected payment = signal<PaymentMethod>('cash_on_delivery');

  protected deliveryFee = computed(() => this.options.feeFor(this.cart.subtotal()));
  protected total = computed(() => Math.round((this.cart.subtotal() + this.deliveryFee()) * 100) / 100);
  protected itemCount = computed(() => {
    const n = this.cart.totalItems(); // every pizza, not just distinct lines
    return `${n} item${n > 1 ? 's' : ''}`;
  });

  constructor() {
    this.api.payments
      .config()
      .then((res) => this.cardEnabled.set(res.data.cardEnabled))
      .catch(() => this.cardEnabled.set(false));

    queueMicrotask(() => {
      const id = this.canceled();
      if (!id) return;
      this.payment.set('card');
      this.api.payments.cancel(id).catch(() => undefined);
      this.toast.success('Payment canceled · cart saved');
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
    });
  }

  clearError(field: Field) {
    if (this.errors()[field]) this.errors.update((e) => ({ ...e, [field]: '' }));
  }

  private validate() {
    const f = this.form;
    const e: Partial<Record<Field, string>> = {};
    if (!f.name.trim()) e.name = 'Name is required';
    if (!f.phone.trim()) e.phone = 'Phone number is required';
    if (!f.address.trim()) e.address = 'Delivery address is required';
    if (!f.city.trim()) e.city = 'City is required';
    return e;
  }

  async submit() {
    const errs = this.validate();
    if (Object.keys(errs).length > 0) {
      this.errors.set(errs);
      return;
    }
    if (this.cart.items().length === 0) {
      this.toast.error('Your cart is empty');
      return;
    }

    this.loading.set(true);
    try {
      const body = {
        items: this.cart.items().map((i) => ({ pizzaId: i._id, quantity: i.quantity, size: i.size, crust: i.crust, toppings: i.toppings, note: i.note })),
        deliveryAddress: { ...this.form },
      };
      if (this.payment() === 'card') {
        // Hand over to Stripe's hosted page; the cart is cleared only after payment succeeds
        const res = await this.api.payments.checkout(body);
        this.redirecting = true;
        window.location.assign(res.data.url);
        return;
      }
      const res = await this.api.orders.place(body);
      this.cart.clearCart();
      this.toast.success('Order placed 🎉');
      this.router.navigate(['/order-confirmation', res.data._id]);
    } catch (err) {
      this.toast.error((err as Error).message);
    } finally {
      if (!this.redirecting) this.loading.set(false); // keep the spinner while the browser leaves for Stripe
    }
  }
}
