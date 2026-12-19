import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { PizzaOptionsService } from '../../core/pizza-options.service';
import { Pizza } from '../../core/models';
import { Icon } from '../../shared/icon';
import { PizzaCard } from '../../shared/pizza-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, PizzaCard],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private api = inject(ApiService);
  private options = inject(PizzaOptionsService);
  /** Hero badge: "Free over $30", "Flat $3.99 fee" or "Free on every order" */
  protected deliveryLabel = computed(() => {
    const usd = (n: number) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
    const fee = this.options.deliveryFee(), min = this.options.freeDeliveryMin();
    if (!fee) return 'Free on every order';
    return min ? `Free over ${usd(min)}` : `Flat ${usd(fee)} fee`;
  });

  protected featured = signal<Pizza[]>([]);
  protected loading = signal(true);

  protected readonly testimonials = [
    { id: 1, name: 'Emily Carter', location: 'Tribeca, NY', rating: 5, text: 'The crust has that perfect char and chew, and the order arrived hotter than places two blocks closer. It has become our Friday-night default.', avatar: 'E' },
    { id: 2, name: 'Michael Johnson', location: 'SoHo, NY', rating: 5, text: 'Ordering takes under a minute and the tracking is spot on. The Quattro Formaggi is the one my kids ask for by name.', avatar: 'M' },
    { id: 3, name: 'Sarah Martinez', location: 'Lower East Side, NY', rating: 5, text: 'The Wild Mushroom Truffle tastes like something from a sit-down restaurant. Generous toppings, balanced flavors and consistent every time.', avatar: 'S' },
  ];

  protected readonly categories = [
    { name: 'Classic', emoji: '🍕', desc: 'Time-tested recipes done right', color: '#ffedd5' },
    { name: 'Cheese Lovers', emoji: '🧀', desc: 'Layered blends of melted cheese', color: '#fef9c3' },
    { name: 'Vegetarian', emoji: '🥦', desc: 'Seasonal vegetables, no meat', color: '#dcfce7' },
    { name: 'Spicy', emoji: '🌶️', desc: 'Peppers, chili oil and real heat', color: '#fee2e2' },
    { name: 'Premium', emoji: '👑', desc: 'Chef-selected specialty toppings', color: '#ede9fe' },
  ];

  protected readonly stars = (n: number) => Array.from({ length: n }, (_, i) => i);

  constructor() {
    this.api.pizzas
      .getAll({ sort: 'rating' })
      .then((res) => this.featured.set(res.data.slice(0, 6)))
      .catch(() => {})
      .finally(() => this.loading.set(false));
  }
}
