import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { PizzaOptionsService } from '../../core/pizza-options.service';
import { PricePipe } from '../../core/format.pipes';
import { Icon } from '../../shared/icon';
import { FreeDeliveryProgress } from '../../shared/free-delivery-progress';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, Icon, PricePipe, FreeDeliveryProgress],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cart-page">
      @if (cart.items().length === 0) {
        <section class="page-hero">
          <div class="container"><h1>Your Cart</h1><p>Nothing here yet</p></div>
        </section>
        <div class="container">
          <div class="empty-state" style="padding-top: 100px">
            <div class="empty-icon">🛒</div>
            <h3>Your cart is empty</h3>
            <p>Browse the menu and add a pizza to get started.</p>
            <a routerLink="/menu" class="btn btn-primary btn-lg"><app-icon name="shopping-bag" [size]="18" /> Browse the Menu</a>
          </div>
        </div>
      } @else {
        <section class="page-hero">
          <div class="container"><h1>Your Cart</h1><p>{{ itemLabel() }} in your order</p></div>
        </section>

        <div class="container cart-container">
          <div class="cart-grid">
            <!-- Items -->
            <div class="cart-items">
              <div class="cart-items-header">
                <h2>Items</h2>
                <button class="btn-clear-cart" (click)="cart.clearCart()"><app-icon name="trash-2" [size]="15" /> Remove All</button>
              </div>

              @for (item of cart.items(); track item.key) {
                <div class="cart-item">
                  <div class="cart-item-image"><img [src]="item.image" [alt]="item.name" /></div>
                  <div class="cart-item-info">
                    <h3>{{ item.name }}</h3>
                    <span class="item-options">{{ options.describe(item) }}</span>
                    @if (item.note) { <span class="item-note">“{{ item.note }}”</span> }
                    <p class="cart-item-unit-price">{{ item.price | price }} each</p>
                  </div>
                  <div class="cart-item-qty">
                    <button class="qty-btn" (click)="cart.updateQuantity(item.key, item.quantity - 1)" [disabled]="item.quantity <= 1" aria-label="Decrease quantity">
                      <app-icon name="minus" [size]="14" />
                    </button>
                    <span class="qty-value" [attr.aria-label]="'Quantity: ' + item.quantity">{{ item.quantity }}</span>
                    <button class="qty-btn" (click)="cart.updateQuantity(item.key, item.quantity + 1)" aria-label="Increase quantity">
                      <app-icon name="plus" [size]="14" />
                    </button>
                  </div>
                  <div class="cart-item-total"><strong>{{ item.price * item.quantity | price }}</strong></div>
                  <button class="cart-remove-btn" (click)="cart.removeItem(item.key)" [attr.aria-label]="'Remove ' + item.name">
                    <app-icon name="trash-2" [size]="16" />
                  </button>
                </div>
              }
            </div>

            <!-- Summary -->
            <div class="cart-summary">
              <div class="summary-card">
                <h2>Order Summary</h2>
                <div class="summary-rows">
                  <div class="summary-row"><span>Subtotal ({{ itemLabel() }})</span><strong>{{ cart.subtotal() | price }}</strong></div>
                  <div class="summary-row"><span>Delivery Fee</span><strong>{{ deliveryFee() ? (deliveryFee() | price) : 'Free' }}</strong></div>
                  <app-free-delivery-progress />
                  <div class="summary-divider"></div>
                  <div class="summary-row summary-total"><span>Total</span><strong>{{ total() | price }}</strong></div>
                </div>

                <div class="summary-payment-note"><span>💳</span><span>Pay by card or cash on delivery</span></div>

                <a routerLink="/checkout" class="btn btn-primary btn-lg checkout-btn">Continue to Checkout <app-icon name="arrow-right" [size]="18" /></a>
                <a routerLink="/menu" class="btn btn-outline" style="width: 100%; margin-top: 12px; text-align: center">Add More Items</a>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class CartPage {
  protected cart = inject(CartService);
  protected options = inject(PizzaOptionsService);
  protected deliveryFee = computed(() => this.options.feeFor(this.cart.subtotal()));
  protected total = computed(() => Math.round((this.cart.subtotal() + this.deliveryFee()) * 100) / 100);
  protected itemLabel = computed(() => {
    const n = this.cart.totalItems(); // every pizza, not just distinct lines
    return `${n} item${n > 1 ? 's' : ''}`;
  });
}
