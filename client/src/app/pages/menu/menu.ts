import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { PIZZA_CATEGORIES } from '../../core/helpers';
import { Pizza } from '../../core/models';
import { Icon } from '../../shared/icon';
import { PizzaCard } from '../../shared/pizza-card';

@Component({
  selector: 'app-menu',
  imports: [FormsModule, Icon, PizzaCard],
  templateUrl: './menu.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuPage {
  private api = inject(ApiService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  protected readonly categories = ['All', ...PIZZA_CATEGORIES];
  protected readonly sorts = [
    { value: 'rating', label: 'Highest Rated' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
  ];

  protected pizzas = signal<Pizza[]>([]);
  protected loading = signal(true);
  protected search = signal('');
  protected debouncedSearch = signal('');
  protected sort = signal('rating');
  /** Category comes from the URL (?category=...), so footer/home links work too. */
  protected category = toSignal(
    this.route.queryParamMap.pipe(map((q) => q.get('category') || 'All')),
    { initialValue: 'All' },
  );

  private requestId = 0;

  constructor() {
    // Debounce the search box
    effect((onCleanup) => {
      const term = this.search();
      const t = setTimeout(() => this.debouncedSearch.set(term), 400);
      onCleanup(() => clearTimeout(t));
    });

    // Re-fetch whenever a filter changes
    effect(() => {
      const params = {
        sort: this.sort(),
        search: this.debouncedSearch() || undefined,
        category: this.category() !== 'All' ? this.category() : undefined,
      };
      const id = ++this.requestId;
      this.loading.set(true);
      this.api.pizzas
        .getAll(params)
        .then((res) => id === this.requestId && this.pizzas.set(res.data))
        .catch(() => id === this.requestId && this.pizzas.set([]))
        .finally(() => id === this.requestId && this.loading.set(false));
    });
  }

  setCategory(cat: string) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: cat === 'All' ? null : cat },
      replaceUrl: true,
    });
  }

  clearFilters() {
    this.search.set('');
    this.setCategory('All');
  }
}
