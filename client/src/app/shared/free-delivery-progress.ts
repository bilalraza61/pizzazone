import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CartService } from '../core/cart.service';
import { PizzaOptionsService } from '../core/pizza-options.service';
import { PricePipe } from '../core/format.pipes';
import { Icon } from './icon';

/**
 * Progress toward free delivery for the current cart, used in the cart and checkout summaries.
 * Hidden when there is no free-delivery offer or delivery is already free for everyone.
 */
@Component({
  selector: 'app-free-delivery-progress',
  imports: [Icon, PricePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (offer()) {
      <div class="free-delivery" [class.unlocked]="!toFree()">
        @if (toFree()) {
          <p class="free-delivery-hint"><app-icon name="bike" [size]="14" /> Add {{ toFree() | price }} more for free delivery</p>
        } @else {
          <p class="free-delivery-hint unlocked"><app-icon name="check-circle-2" [size]="14" /> You've unlocked free delivery</p>
        }
        <div class="free-delivery-bar" role="progressbar" aria-label="Progress to free delivery"
             aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="progress()">
          <span [style.width.%]="progress()"></span>
        </div>
        @if (toFree()) {
          <div class="free-delivery-scale"><span>{{ cart.subtotal() | price }}</span><span>{{ options.freeDeliveryMin() | price }}</span></div>
        }
      </div>
    }
  `,
})
export class FreeDeliveryProgress {
  protected cart = inject(CartService);
  protected options = inject(PizzaOptionsService);

  protected offer = computed(() => this.options.freeDeliveryMin() > 0 && this.options.deliveryFee() > 0);
  protected toFree = computed(() => this.options.amountToFree(this.cart.subtotal()));
  protected progress = computed(() => Math.min(100, Math.round((this.cart.subtotal() / this.options.freeDeliveryMin()) * 100)));
}
