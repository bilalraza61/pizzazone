import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, OrderItem, Pizza, PizzaOptions, PizzaSelection } from './models';
import { DELIVERY_FEE } from './helpers';

/** Same list the server prices from; used until /api/pizzas/options has loaded */
const FALLBACK: PizzaOptions = {
  sizes: [
    { id: 'small', name: 'Small', inches: 10, priceDelta: -3 },
    { id: 'medium', name: 'Medium', inches: 12, priceDelta: 0 },
    { id: 'large', name: 'Large', inches: 14, priceDelta: 4 },
  ],
  crusts: [
    { id: 'classic', name: 'Classic', priceDelta: 0 },
    { id: 'thin', name: 'Thin', priceDelta: 0 },
    { id: 'gluten-free', name: 'Gluten-free', priceDelta: 2 },
  ],
  toppings: [
    { id: 'extra-cheese', name: 'Extra cheese', price: 1.5, vegetarian: true },
    { id: 'mushrooms', name: 'Mushrooms', price: 1.25, vegetarian: true },
    { id: 'olives', name: 'Black olives', price: 1, vegetarian: true },
    { id: 'jalapenos', name: 'Jalapeños', price: 1, vegetarian: true },
    { id: 'onions', name: 'Red onion', price: 0.75, vegetarian: true },
    { id: 'peppers', name: 'Bell peppers', price: 1, vegetarian: true },
    { id: 'chicken', name: 'Grilled chicken', price: 2, vegetarian: false },
    { id: 'pepperoni', name: 'Pepperoni', price: 2, vegetarian: false },
  ],
  defaults: { size: 'medium', crust: 'classic' },
  maxNoteLength: 120,
  deliveryFee: DELIVERY_FEE,
  freeDeliveryMin: 30,
};

const cents = (n: number) => Math.round(n * 100);

/** Pizza customization options and price maths (display only — the server recalculates every order). */
@Injectable({ providedIn: 'root' })
export class PizzaOptionsService {
  private http = inject(HttpClient);
  readonly options = signal<PizzaOptions>(FALLBACK);
  /** Current delivery fee (admin-editable) */
  readonly deliveryFee = computed(() => this.options().deliveryFee ?? DELIVERY_FEE);
  /** Subtotal that earns free delivery (0 = no offer) */
  readonly freeDeliveryMin = computed(() => this.options().freeDeliveryMin ?? 0);

  /** Delivery fee for this subtotal, the same rule the server uses */
  feeFor(subtotal: number) {
    const min = this.freeDeliveryMin();
    return min > 0 && cents(subtotal) >= cents(min) ? 0 : this.deliveryFee();
  }

  /** How much more the customer needs to add for free delivery (0 if none applies) */
  amountToFree(subtotal: number) {
    const min = this.freeDeliveryMin();
    return min > 0 && this.deliveryFee() > 0 && cents(subtotal) < cents(min) ? (cents(min) - cents(subtotal)) / 100 : 0;
  }
  private loaded = false;

  load() {
    if (this.loaded) return;
    this.loaded = true;
    firstValueFrom(this.http.get<ApiResponse<PizzaOptions>>('/api/pizzas/options'))
      .then((res) => this.options.set(res.data))
      .catch(() => (this.loaded = false));
  }

  /** Force a reload (e.g. after an admin changes prices) */
  refresh() {
    this.loaded = false;
    this.load();
  }

  defaultSelection(): PizzaSelection {
    const d = this.options().defaults;
    return { size: d.size, crust: d.crust, toppings: [], note: '' };
  }

  /** Toppings allowed on this pizza (no meat on vegetarian pizzas) */
  toppingsFor(pizza: Pick<Pizza, 'isVegetarian'>) {
    return this.options().toppings.filter((t) => !pizza.isVegetarian || t.vegetarian);
  }

  unitPrice(basePrice: number, sel: PizzaSelection) {
    const o = this.options();
    const size = o.sizes.find((s) => s.id === sel.size)?.priceDelta ?? 0;
    const crust = o.crusts.find((c) => c.id === sel.crust)?.priceDelta ?? 0;
    const tops = sel.toppings.reduce((sum, id) => sum + cents(o.toppings.find((t) => t.id === id)?.price ?? 0), 0);
    return Math.max(cents(basePrice) + cents(size) + cents(crust) + tops, 100) / 100;
  }

  /** e.g. "Large · Thin crust · + Extra cheese, Olives" — empty for the default pizza */
  describe(sel: Pick<PizzaSelection, 'size' | 'crust' | 'toppings'>) {
    const o = this.options();
    const parts: string[] = [];
    const size = o.sizes.find((s) => s.id === sel.size);
    const crust = o.crusts.find((c) => c.id === sel.crust);
    if (size) parts.push(size.name);
    if (crust && crust.id !== o.defaults.crust) parts.push(`${crust.name} crust`);
    const tops = sel.toppings.map((id) => o.toppings.find((t) => t.id === id)?.name).filter(Boolean);
    if (tops.length) parts.push(`+ ${tops.join(', ')}`);
    return parts.join(' · ');
  }

  /** Map a saved order item (display names) back to option ids, for "Order Again" */
  selectionFromOrderItem(item: OrderItem): PizzaSelection {
    const o = this.options();
    const byName = <T extends { id: string; name: string }>(list: T[], name: string | undefined, fallback: string) =>
      list.find((x) => x.name.toLowerCase() === (name || '').toLowerCase())?.id ?? fallback;
    return {
      size: byName(o.sizes, item.size, o.defaults.size),
      crust: byName(o.crusts, item.crust, o.defaults.crust),
      toppings: (item.toppings || []).map((n) => byName(o.toppings, n, '')).filter(Boolean),
      note: item.note || '',
    };
  }
}

/** Order item → "Large · Thin crust · + Extra cheese" (works on stored display names) */
export const orderItemOptions = (item: OrderItem) => {
  const parts: string[] = [];
  if (item.size) parts.push(item.size);
  if (item.crust && item.crust !== 'Classic') parts.push(`${item.crust} crust`);
  if (item.toppings?.length) parts.push(`+ ${item.toppings.join(', ')}`);
  return parts.join(' · ');
};
