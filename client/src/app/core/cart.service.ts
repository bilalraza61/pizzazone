import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { CartItem, PizzaSelection } from './models';
import { PizzaOptionsService } from './pizza-options.service';

const STORAGE_KEY = 'pizzazone_cart';

/** Same pizza with different choices = different cart line */
export const cartKey = (pizzaId: string, sel: PizzaSelection) =>
  [pizzaId, sel.size, sel.crust, [...sel.toppings].sort().join('+'), sel.note.trim().toLowerCase()].join('|');

/** Cart state, persisted to localStorage. Lines are identified by `key`, not pizza id. */
@Injectable({ providedIn: 'root' })
export class CartService {
  readonly items = signal<CartItem[]>(this.restore());
  readonly totalItems = computed(() => this.items().reduce((sum, i) => sum + i.quantity, 0));
  readonly subtotal = computed(() => this.items().reduce((sum, i) => sum + i.price * i.quantity, 0));

  private options = inject(PizzaOptionsService);

  constructor() {
    effect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items())));

    // When prices change (admin edits, or options finish loading), re-price lines so the cart matches what the
    // server will charge. Toppings that were switched off are dropped from the line.
    effect(() => {
      const opts = this.options.options();
      const activeIds = new Set(opts.toppings.map((t) => t.id));
      untracked(() =>
        this.items.update((items) => {
          let changed = false;
          const next = items.map((i) => {
            const toppings = i.toppings.filter((t) => activeIds.has(t));
            const price = this.options.unitPrice(i.basePrice, { ...i, toppings });
            if (price === i.price && toppings.length === i.toppings.length) return i;
            changed = true;
            const sel = { size: i.size, crust: i.crust, toppings, note: i.note };
            return { ...i, toppings, price, key: cartKey(i._id, sel) };
          });
          return changed ? next : items;
        }),
      );
    });
  }

  private restore(): CartItem[] {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as Partial<CartItem>[];
      // Upgrade carts saved before customization existed (default Medium / Classic)
      return stored
        .filter((i) => i && i._id && i.name)
        .map((i) => {
          const sel = { size: i.size || 'medium', crust: i.crust || 'classic', toppings: i.toppings || [], note: i.note || '' };
          if (sel.size === 'Medium') sel.size = 'medium';
          return {
            ...sel,
            key: i.key || cartKey(i._id!, sel),
            _id: i._id!,
            name: i.name!,
            image: i.image || '',
            basePrice: i.basePrice ?? i.price ?? 0,
            price: i.price ?? 0,
            quantity: i.quantity && i.quantity > 0 ? i.quantity : 1,
            isVegetarian: i.isVegetarian,
          };
        });
    } catch {
      return [];
    }
  }

  addItem(item: Omit<CartItem, 'quantity' | 'key'>, quantity = 1) {
    const key = cartKey(item._id, item);
    this.items.update((prev) =>
      prev.some((i) => i.key === key)
        ? prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + quantity } : i))
        : [...prev, { ...item, key, quantity }],
    );
  }

  removeItem(key: string) {
    this.items.update((prev) => prev.filter((i) => i.key !== key));
  }

  updateQuantity(key: string, quantity: number) {
    if (quantity < 1) return;
    this.items.update((prev) => prev.map((i) => (i.key === key ? { ...i, quantity } : i)));
  }

  clearCart() {
    this.items.set([]);
  }
}
