import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CartService } from '../core/cart.service';
import { PizzaDetailService } from '../core/pizza-detail.service';
import { PizzaOptionsService } from '../core/pizza-options.service';
import { ToastService } from '../core/toast.service';
import { PricePipe } from '../core/format.pipes';
import { PizzaSelection } from '../core/models';
import { Icon } from './icon';

/** Side drawer (desktop) / bottom sheet (mobile) to customize a pizza before adding it to the cart. */
@Component({
  selector: 'app-pizza-detail',
  imports: [FormsModule, Icon, PricePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'close()' },
  template: `
    @if (detail.pizza(); as p) {
      <div class="pd-backdrop" (click)="close()"></div>
      <aside class="pd-panel" role="dialog" aria-modal="true" [attr.aria-label]="'Customize ' + p.name">
        <button class="pd-close" (click)="close()" aria-label="Close"><app-icon name="x" [size]="20" /></button>

        <div class="pd-scroll">
          <div class="pd-image">
            <img [src]="p.image" [alt]="p.name" />
            <span class="pizza-card-category" [attr.data-cat]="p.category">{{ p.category }}</span>
          </div>

          <div class="pd-body">
            <div class="pd-title-row">
              <h2>{{ p.name }}</h2>
              <div class="pizza-rating"><app-icon name="star" [size]="14" fill="currentColor" /><span>{{ p.rating.toFixed(1) }}</span></div>
            </div>
            <div class="pd-tags">
              @if (p.isVegetarian) { <span class="badge badge-veg"><app-icon name="leaf" [size]="11" /> Vegetarian</span> }
              @if (p.isSpicy) { <span class="badge badge-spicy"><app-icon name="flame" [size]="11" /> Spicy</span> }
            </div>
            <p class="pd-desc">{{ p.description }}</p>

            <section class="pd-section">
              <h3>Size</h3>
              <div class="pd-choice-grid pd-3">
                @for (s of opts().sizes; track s.id) {
                  <label class="pd-choice" [class.selected]="sel().size === s.id">
                    <input type="radio" name="pd-size" [checked]="sel().size === s.id" (change)="set({ size: s.id })" />
                    <strong>{{ s.name }}</strong>
                    <small>{{ s.inches }}" · {{ p.price + s.priceDelta | price }}</small>
                  </label>
                }
              </div>
            </section>

            <section class="pd-section">
              <h3>Crust</h3>
              <div class="pd-choice-grid pd-3">
                @for (c of opts().crusts; track c.id) {
                  <label class="pd-choice" [class.selected]="sel().crust === c.id">
                    <input type="radio" name="pd-crust" [checked]="sel().crust === c.id" (change)="set({ crust: c.id })" />
                    <strong>{{ c.name }}</strong>
                    <small>{{ c.priceDelta ? '+' + (c.priceDelta | price) : 'Included' }}</small>
                  </label>
                }
              </div>
            </section>

            <section class="pd-section">
              <h3>Extra toppings <span class="pd-optional">Optional</span></h3>
              <div class="pd-toppings">
                @for (t of toppings(); track t.id) {
                  <label class="pd-topping" [class.selected]="sel().toppings.includes(t.id)">
                    <input type="checkbox" [checked]="sel().toppings.includes(t.id)" (change)="toggle(t.id)" />
                    <span class="pd-check"><app-icon name="check" [size]="12" /></span>
                    <span class="pd-topping-name">{{ t.name }}</span>
                    <span class="pd-topping-price">+{{ t.price | price }}</span>
                  </label>
                }
              </div>
              @if (p.isVegetarian) { <p class="pd-hint">Meat toppings are not available on vegetarian pizzas.</p> }
            </section>

            <section class="pd-section">
              <h3><label for="pd-note">Special request <span class="pd-optional">Optional</span></label></h3>
              <textarea id="pd-note" class="form-input" rows="2" [maxlength]="opts().maxNoteLength" placeholder="e.g. well done, light sauce, no onion"
                        [ngModel]="sel().note" (ngModelChange)="set({ note: $event })"></textarea>
              <p class="pd-hint pd-counter">{{ sel().note.length }}/{{ opts().maxNoteLength }}</p>
            </section>
          </div>
        </div>

        @if (freeOffer() && p.isAvailable !== false) {
          <div class="pd-free" [class.unlocked]="!toFreeAfter()" aria-live="polite">
            @if (cartHasFree()) {
              <app-icon name="check-circle-2" [size]="15" /> <span>Your order already gets <strong>free delivery</strong></span>
            } @else if (!toFreeAfter()) {
              <app-icon name="check-circle-2" [size]="15" /> <span>Adding this unlocks <strong>free delivery</strong></span>
            } @else {
              <app-icon name="bike" [size]="15" /> <span>Add <strong>{{ toFreeAfter() | price }}</strong> more after this for free delivery</span>
            }
            <span class="pd-free-bar" aria-hidden="true"><span [style.width.%]="progressAfter()"></span></span>
          </div>
        }

        <footer class="pd-footer">
          <div class="qty-control">
            <button class="qty-btn" (click)="qty.set(qty() - 1)" [disabled]="qty() <= 1" aria-label="Decrease quantity"><app-icon name="minus" [size]="14" /></button>
            <span class="qty-value" [attr.aria-label]="'Quantity: ' + qty()">{{ qty() }}</span>
            <button class="qty-btn" (click)="qty.set(qty() + 1)" [disabled]="qty() >= 20" aria-label="Increase quantity"><app-icon name="plus" [size]="14" /></button>
          </div>
          <button class="btn btn-primary btn-lg pd-add" (click)="add()" [disabled]="p.isAvailable === false">
            @if (p.isAvailable === false) { Sold out } @else {
              <app-icon name="shopping-cart" [size]="18" /> Add to cart · {{ total() | price }}
            }
          </button>
        </footer>
      </aside>
    }
  `,
})
export class PizzaDetail {
  protected detail = inject(PizzaDetailService);
  private options = inject(PizzaOptionsService);
  private cart = inject(CartService);
  private toast = inject(ToastService);

  protected opts = this.options.options;
  protected sel = signal<PizzaSelection>(this.options.defaultSelection());
  protected qty = signal(1);

  protected toppings = computed(() => {
    const p = this.detail.pizza();
    return p ? this.options.toppingsFor(p) : [];
  });
  protected unit = computed(() => {
    const p = this.detail.pizza();
    return p ? this.options.unitPrice(p.price, this.sel()) : 0;
  });
  protected total = computed(() => this.unit() * this.qty());

  // Free delivery: what the cart would be with this pizza added
  protected freeOffer = computed(() => this.options.freeDeliveryMin() > 0 && this.options.deliveryFee() > 0);
  protected cartHasFree = computed(() => this.options.amountToFree(this.cart.subtotal()) === 0);
  protected toFreeAfter = computed(() => this.options.amountToFree(this.cart.subtotal() + this.total()));
  protected progressAfter = computed(() =>
    Math.min(100, Math.round(((this.cart.subtotal() + this.total()) / this.options.freeDeliveryMin()) * 100)),
  );

  constructor() {
    this.options.load();
    // Reset choices whenever a new pizza opens, and lock page scroll while open
    effect(() => {
      const open = !!this.detail.pizza();
      if (open) {
        this.sel.set(this.options.defaultSelection());
        this.qty.set(1);
      }
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }

  set(patch: Partial<PizzaSelection>) {
    this.sel.update((s) => ({ ...s, ...patch }));
  }

  toggle(id: string) {
    this.sel.update((s) => ({
      ...s,
      toppings: s.toppings.includes(id) ? s.toppings.filter((t) => t !== id) : [...s.toppings, id],
    }));
  }

  close() {
    this.detail.close();
  }

  add() {
    const p = this.detail.pizza();
    if (!p) return;
    const sel = { ...this.sel(), note: this.sel().note.trim() };
    this.cart.addItem(
      { _id: p._id, name: p.name, image: p.image, basePrice: p.price, price: this.unit(), isVegetarian: p.isVegetarian, ...sel },
      this.qty(),
    );
    this.toast.success(this.qty() > 1 ? `Added ${this.qty()} to cart 🍕` : 'Added to cart 🍕');
    this.close();
  }
}
