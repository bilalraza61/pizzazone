import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { PizzaOptionsService } from '../../core/pizza-options.service';
import { ToastService } from '../../core/toast.service';
import { PricePipe } from '../../core/format.pipes';
import { PizzaOptions } from '../../core/models';
import { Icon } from '../../shared/icon';

interface Row { id: string; name: string; vegetarian: boolean; price: number | null; active: boolean; savedPrice: number; savedActive: boolean }
/** A size or crust surcharge. Medium (the menu price) is locked at 0. */
interface DeltaRow { id: string; name: string; hint: string; value: number | null; saved: number; min: number; max: number; locked: boolean }

const BASE_SIZE = 'medium';
const EXAMPLE_PRICE = 15.99;
const round = (n: number) => Math.round(n * 100) / 100;
const inRange = (v: number | null, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

@Component({
  selector: 'app-admin-toppings',
  imports: [FormsModule, Icon, PricePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin-toppings-page">
      <div class="admin-page-header">
        <div>
          <h2>Toppings</h2>
          <p class="admin-page-desc">Set size, crust, topping and delivery prices, and switch toppings on or off. Changes apply to new orders immediately.</p>
        </div>
        <div class="tp-header-actions">
          <button class="btn btn-outline btn-sm" (click)="reset()" [disabled]="!dirty() || saving()">Discard</button>
          <button class="btn btn-primary btn-sm" (click)="save()" [disabled]="!dirty() || saving() || invalid()">
            @if (saving()) { <div class="spinner spinner-sm"></div> Saving... } @else { <app-icon name="check" [size]="15" /> Save Changes }
          </button>
        </div>
      </div>

      @if (loading()) {
        <div class="loading-center"><div class="spinner"></div></div>
      } @else {
        <div class="tp-grid">
          <!-- Sizes -->
          <div class="card tp-card tp-small-card">
            <div class="tp-card-head">
              <h3>Sizes</h3>
              <p>Added to each pizza's menu price, which is the Medium price. Use a minus for Small.</p>
            </div>
            @for (r of sizes(); track r.id) {
              <div class="tp-row tp-delta-row" [class.changed]="deltaChanged(r)">
                <span class="tp-name">
                  <span class="tp-label">{{ r.name }} <small class="tp-hint">{{ r.hint }}</small></span>
                  @if (deltaChanged(r)) { <small class="tp-was">was {{ signed(r.saved) }}</small> }
                </span>
                @if (r.locked) {
                  <span class="tp-locked"><app-icon name="lock" [size]="13" /> Menu price</span>
                } @else {
                  <span class="tp-price-cell">
                    <span class="tp-dollar">$</span>
                    <input type="number" class="form-input tp-price" [class.error]="!deltaValid(r)" [min]="r.min" [max]="r.max" step="0.5"
                           [ngModel]="r.value" (ngModelChange)="setDelta(sizes, r.id, $event)" [attr.aria-label]="r.name + ' price change'" />
                  </span>
                }
              </div>
            }
            <p class="tp-example">Example: a {{ example | price }} pizza costs
              @for (r of sizes(); track r.id; let last = $last) { <strong>{{ preview(r) | price }}</strong> {{ r.name }}{{ last ? '.' : ',' }} }
            </p>
            @if (sizesInvalid()) { <p class="form-error tp-error">Small must be between −$15 and $0, and Large between $0 and $15.</p> }
          </div>

          <!-- Crusts -->
          <div class="card tp-card tp-small-card">
            <div class="tp-card-head">
              <h3>Crusts</h3>
              <p>Extra charge for each crust. Use 0 to include it at no cost.</p>
            </div>
            @for (r of crusts(); track r.id) {
              <div class="tp-row tp-delta-row" [class.changed]="deltaChanged(r)">
                <span class="tp-name">
                  <span class="tp-label">{{ r.name }} <small class="tp-hint">{{ r.hint }}</small></span>
                  @if (deltaChanged(r)) { <small class="tp-was">was {{ r.saved ? '+' + (r.saved | price) : 'included' }}</small> }
                </span>
                <span class="tp-price-cell">
                  <span class="tp-dollar">+$</span>
                  <input type="number" class="form-input tp-price" [class.error]="!deltaValid(r)" [min]="r.min" [max]="r.max" step="0.5"
                         [ngModel]="r.value" (ngModelChange)="setDelta(crusts, r.id, $event)" [attr.aria-label]="r.name + ' crust surcharge'" />
                </span>
              </div>
            }
            @if (crustsInvalid()) { <p class="form-error tp-error">Crust charges must be between $0 and $10.</p> }
          </div>

          <!-- Delivery -->
          <div class="card tp-card tp-small-card">
            <div class="tp-card-head">
              <h3>Delivery</h3>
              <p>Flat fee per order, waived once the order reaches the free-delivery amount. Use 0 to turn either off.</p>
            </div>
            <div class="tp-row tp-delta-row" [class.changed]="feeChanged()">
              <span class="tp-name">
                <span class="tp-label">Delivery fee</span>
                @if (feeChanged()) { <small class="tp-was">was {{ savedFee() ? (savedFee() | price) : 'free' }}</small> }
              </span>
              <span class="tp-price-cell">
                <span class="tp-dollar">$</span>
                <input type="number" class="form-input tp-price" [class.error]="feeInvalid()" min="0" max="20" step="0.5"
                       [ngModel]="fee()" (ngModelChange)="fee.set($event)" aria-label="Delivery fee" />
              </span>
            </div>
            <div class="tp-row tp-delta-row" [class.changed]="minChanged()">
              <span class="tp-name">
                <span class="tp-label">Free delivery over</span>
                @if (minChanged()) { <small class="tp-was">was {{ savedMin() ? (savedMin() | price) : 'off' }}</small> }
              </span>
              <span class="tp-price-cell">
                <span class="tp-dollar">$</span>
                <input type="number" class="form-input tp-price" [class.error]="minInvalid()" min="0" max="500" step="5"
                       [ngModel]="freeMin()" (ngModelChange)="freeMin.set($event)" aria-label="Free delivery minimum" />
              </span>
            </div>
            <p class="tp-example">
              @if (feeInvalid()) { Delivery fee must be from $0 to $20. }
              @else if (minInvalid()) { Free-delivery amount must be from $0 to $500. }
              @else if (fee() === 0) { Delivery is <strong>free</strong> on every order. }
              @else if (freeMin()) { Customers pay <strong>{{ fee() | price }}</strong>, or nothing on orders of <strong>{{ freeMin() | price }}</strong> or more. }
              @else { Customers pay <strong>{{ fee() | price }}</strong> on every order. }
            </p>
          </div>
        </div>

        <!-- Toppings -->
        <div class="card tp-card">
          <div class="tp-card-head">
            <h3>Toppings</h3>
            <p>Price per extra topping. Switched-off toppings disappear from the pizza panel.</p>
          </div>
          <div class="tp-table" role="table" aria-label="Topping prices">
            <div class="tp-row tp-head" role="row">
              <span role="columnheader">Topping</span><span role="columnheader" class="tp-type">Type</span>
              <span role="columnheader">Price (USD)</span><span role="columnheader">Available</span>
            </div>
            @for (r of rows(); track r.id) {
              <div class="tp-row" role="row" [class.off]="!r.active" [class.changed]="isChanged(r)">
                <span class="tp-name" role="cell">
                  <span class="tp-label">{{ r.name }}</span>
                  <small class="tp-type-sm" [class.veg]="r.vegetarian">{{ r.vegetarian ? 'Vegetarian' : 'Meat' }}</small>
                  @if (isChanged(r)) { <small class="tp-was">was {{ r.savedPrice | price }}{{ r.savedActive !== r.active ? (r.savedActive ? ', on' : ', off') : '' }}</small> }
                </span>
                <span role="cell" class="tp-type">
                  <span class="badge" [class.badge-veg]="r.vegetarian" [class.badge-spicy]="!r.vegetarian">{{ r.vegetarian ? 'Vegetarian' : 'Meat' }}</span>
                </span>
                <span role="cell" class="tp-price-cell">
                  <span class="tp-dollar">$</span>
                  <input type="number" class="form-input tp-price" [class.error]="!validPrice(r.price)" min="0" max="20" step="0.25"
                         [ngModel]="r.price" (ngModelChange)="update(r.id, { price: $event })" [attr.aria-label]="r.name + ' price'" />
                </span>
                <span role="cell">
                  <label class="tp-switch" [attr.aria-label]="r.name + ' available'">
                    <input type="checkbox" [ngModel]="r.active" (ngModelChange)="update(r.id, { active: $event })" />
                    <span class="tp-slider"></span>
                  </label>
                </span>
              </div>
            }
          </div>
          @if (toppingsInvalid()) { <p class="form-error tp-error">Topping prices must be between $0 and $20.</p> }
        </div>

        <p class="tp-note"><app-icon name="clock" [size]="14" /> Orders that were already placed keep the prices they were charged.</p>
      }
    </div>
  `,
  styles: `
    .tp-header-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .tp-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 16px; }
    .tp-card { padding: 8px 0; overflow-x: auto; margin-top: 16px; }
    .tp-grid .tp-card { margin-top: 0; }
    .tp-card-head { padding: 12px 20px 8px; }
    .tp-card-head h3 { font-size: 16px; margin: 0 0 4px; }
    .tp-card-head p { font-size: 13px; color: var(--gray-500, #6b7280); margin: 0; }
    .tp-table { min-width: 520px; }
    .tp-row { display: grid; grid-template-columns: minmax(160px, 2fr) 1fr 1fr 110px; align-items: center; gap: 12px; padding: 12px 20px; border-bottom: 1px solid var(--gray-100, #f3f4f6); }
    .tp-row:last-child { border-bottom: 0; }
    .tp-delta-row { grid-template-columns: minmax(0, 1fr) auto; min-height: 62px; }
    .tp-head { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--gray-500, #6b7280); }
    .tp-row.off .tp-label { color: var(--gray-400, #9ca3af); text-decoration: line-through; }
    .tp-type-sm { display: none; font-size: 12px; font-weight: 600; color: #b91c1c; }
    .tp-type-sm.veg { color: #15803d; }
    .tp-row.changed { background: #fffbeb; }
    .tp-name { font-weight: 600; display: flex; flex-direction: column; min-width: 0; }
    .tp-hint { font-weight: 500; color: var(--gray-500, #6b7280); }
    .tp-was { font-weight: 500; font-size: 12px; color: #b45309; text-decoration: none; }
    .tp-price-cell { display: flex; align-items: center; gap: 6px; }
    .tp-dollar { color: var(--gray-500, #6b7280); }
    .tp-price { width: 100px; flex: none; padding: 8px 10px; }
    .tp-locked { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--gray-500, #6b7280); background: var(--gray-100, #f3f4f6); padding: 6px 10px; border-radius: 8px; }
    .tp-example { font-size: 13px; color: var(--gray-600, #4b5563); padding: 8px 20px 4px; margin: 0; }
    .tp-switch { position: relative; display: inline-block; width: 44px; height: 24px; cursor: pointer; }
    .tp-switch input { opacity: 0; width: 0; height: 0; }
    .tp-slider { position: absolute; inset: 0; background: var(--gray-300, #d1d5db); border-radius: 999px; transition: background 0.2s; }
    .tp-slider::before { content: ''; position: absolute; width: 18px; height: 18px; left: 3px; top: 3px; background: #fff; border-radius: 50%; transition: transform 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.2); }
    .tp-switch input:checked + .tp-slider { background: #16a34a; }
    .tp-switch input:checked + .tp-slider::before { transform: translateX(20px); }
    .tp-switch input:focus-visible + .tp-slider { outline: 2px solid var(--primary, #e63946); outline-offset: 2px; }
    .tp-error { padding: 4px 20px 8px; margin: 0; }
    .tp-note { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--gray-500, #6b7280); margin: 16px 0 0; }
    @media (max-width: 1300px) {
      .tp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 900px) {
      .tp-grid { grid-template-columns: minmax(0, 1fr); }
    }
    @media (max-width: 640px) {
      .tp-table { min-width: 0; }
      .tp-row { grid-template-columns: minmax(0, 1fr) 96px 48px; gap: 10px; padding: 12px 14px; }
      .tp-delta-row { grid-template-columns: minmax(0, 1fr) auto; }
      .tp-card-head { padding: 12px 14px 8px; }
      .tp-example, .tp-error { padding-left: 14px; padding-right: 14px; }
      .tp-type { display: none; }
      .tp-type-sm { display: block; }
      .tp-price { width: 88px; padding: 8px; }
      .tp-head span:nth-child(3) { font-size: 0; }
      .tp-head span:nth-child(3)::after { content: 'Price'; font-size: 12px; }
      .tp-head span:nth-child(4) { font-size: 0; }
      .tp-head span:nth-child(4)::after { content: 'On'; font-size: 12px; }
    }
  `,
})
export class AdminToppings {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private options = inject(PizzaOptionsService);

  protected rows = signal<Row[]>([]);
  protected sizes = signal<DeltaRow[]>([]);
  protected crusts = signal<DeltaRow[]>([]);
  protected fee = signal<number | null>(null);
  protected savedFee = signal(0);
  protected freeMin = signal<number | null>(null);
  protected savedMin = signal(0);
  protected loading = signal(true);
  protected saving = signal(false);
  protected readonly example = EXAMPLE_PRICE;

  protected isChanged = (r: Row) => r.price !== r.savedPrice || r.active !== r.savedActive;
  protected validPrice = (p: number | null) => inRange(p, 0, 20);
  protected deltaChanged = (r: DeltaRow) => r.value !== r.saved;
  protected deltaValid = (r: DeltaRow) => r.locked || inRange(r.value, r.min, r.max);
  protected signed = (n: number) => (n === 0 ? 'menu price' : `${n > 0 ? '+' : '−'}$${Math.abs(n).toFixed(2)}`);
  protected preview = (r: DeltaRow) => Math.max(1, round(EXAMPLE_PRICE + (inRange(r.value, -100, 100) ? Number(r.value) : r.saved)));

  protected toppingsInvalid = computed(() => this.rows().some((r) => !this.validPrice(r.price)));
  protected sizesInvalid = computed(() => this.sizes().some((r) => !this.deltaValid(r)));
  protected crustsInvalid = computed(() => this.crusts().some((r) => !this.deltaValid(r)));
  protected feeInvalid = computed(() => !inRange(this.fee(), 0, 20));
  protected feeChanged = computed(() => this.fee() !== this.savedFee());
  protected minInvalid = computed(() => !inRange(this.freeMin(), 0, 500));
  protected minChanged = computed(() => this.freeMin() !== this.savedMin());
  protected invalid = computed(() => this.toppingsInvalid() || this.sizesInvalid() || this.crustsInvalid() || this.feeInvalid() || this.minInvalid());
  protected dirty = computed(
    () => this.rows().some(this.isChanged) || this.sizes().some(this.deltaChanged) || this.crusts().some(this.deltaChanged) || this.feeChanged() || this.minChanged(),
  );

  constructor() {
    this.fetch();
  }

  private apply(data: PizzaOptions) {
    this.fee.set(data.deliveryFee);
    this.savedFee.set(data.deliveryFee);
    this.freeMin.set(data.freeDeliveryMin);
    this.savedMin.set(data.freeDeliveryMin);
    this.sizes.set(
      data.sizes.map((s) => {
        const locked = s.id === BASE_SIZE;
        const [min, max] = locked ? [0, 0] : s.priceDelta < 0 || s.id === 'small' ? [-15, 0] : [0, 15];
        return { id: s.id, name: s.name, hint: `${s.inches}"`, value: s.priceDelta, saved: s.priceDelta, min, max, locked };
      }),
    );
    this.crusts.set(
      data.crusts.map((c) => ({ id: c.id, name: c.name, hint: '', value: c.priceDelta, saved: c.priceDelta, min: 0, max: 10, locked: false })),
    );
    this.rows.set(
      data.toppings.map((t) => ({
        id: t.id, name: t.name, vegetarian: t.vegetarian,
        price: t.price, active: t.active !== false, savedPrice: t.price, savedActive: t.active !== false,
      })),
    );
  }

  async fetch() {
    this.loading.set(true);
    try {
      this.apply((await this.api.pizzaOptions.adminGet()).data);
    } catch {
      this.toast.error("Couldn't load prices");
    } finally {
      this.loading.set(false);
    }
  }

  update(id: string, patch: Partial<Pick<Row, 'price' | 'active'>>) {
    this.rows.update((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  setDelta(list: typeof this.sizes, id: string, value: number | null) {
    list.update((rows) => rows.map((r) => (r.id === id ? { ...r, value } : r)));
  }

  reset() {
    this.rows.update((rows) => rows.map((r) => ({ ...r, price: r.savedPrice, active: r.savedActive })));
    this.sizes.update((rows) => rows.map((r) => ({ ...r, value: r.saved })));
    this.crusts.update((rows) => rows.map((r) => ({ ...r, value: r.saved })));
    this.fee.set(this.savedFee());
    this.freeMin.set(this.savedMin());
  }

  async save() {
    if (this.invalid()) return;
    this.saving.set(true);
    try {
      const deltas = (list: DeltaRow[]) =>
        list.filter((r) => !r.locked && this.deltaChanged(r)).map((r) => ({ id: r.id, priceDelta: round(Number(r.value)) }));
      const sizes = deltas(this.sizes());
      const crusts = deltas(this.crusts());
      const toppings = this.rows().filter(this.isChanged).map((r) => ({ id: r.id, price: round(Number(r.price)), active: r.active }));
      this.apply(
        (await this.api.pizzaOptions.update({
          ...(sizes.length && { sizes }),
          ...(crusts.length && { crusts }),
          ...(toppings.length && { toppings }),
          ...(this.feeChanged() && { deliveryFee: round(Number(this.fee())) }),
          ...(this.minChanged() && { freeDeliveryMin: round(Number(this.freeMin())) }),
        })).data,
      );
      this.options.refresh(); // storefront panel and cart use the new prices right away
      this.toast.success('Prices saved');
    } catch (err) {
      this.toast.error((err as Error).message || 'Save failed');
    } finally {
      this.saving.set(false);
    }
  }
}
