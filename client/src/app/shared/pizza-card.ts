import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { PizzaDetailService } from '../core/pizza-detail.service';
import { PricePipe } from '../core/format.pipes';
import { Pizza } from '../core/models';
import { Icon } from './icon';

@Component({
  selector: 'app-pizza-card',
  imports: [Icon, PricePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display:contents' },
  template: `
    @let p = pizza();
    <div class="pizza-card">
      <div class="pizza-card-image clickable" (click)="customize()">
        <img [src]="p.image" [alt]="p.name" loading="lazy" />
        <div class="pizza-card-badges">
          <!-- Tags only add information the category label (top-right) doesn't already show -->
          @if (p.isVegetarian && p.category !== 'Vegetarian') {
            <span class="badge badge-veg"><app-icon name="leaf" [size]="11" /> Veg</span>
          }
          @if (p.isSpicy && p.category !== 'Spicy') {
            <span class="badge badge-spicy"><app-icon name="flame" [size]="11" /> Spicy</span>
          }
        </div>
        <div class="pizza-card-category" [attr.data-cat]="p.category">{{ p.category }}</div>
      </div>

      <div class="pizza-card-body">
        <div class="pizza-card-header">
          <h3 class="pizza-card-name clickable" (click)="customize()">{{ p.name }}</h3>
          <div class="pizza-rating">
            <app-icon name="star" [size]="14" fill="currentColor" />
            <span>{{ p.rating.toFixed(1) }}</span>
          </div>
        </div>
        <p class="pizza-card-desc">{{ p.description }}</p>
        <button type="button" class="pizza-card-customize" (click)="customize()">Choose size, crust &amp; toppings ›</button>
        <div class="pizza-card-footer">
          <span class="pizza-price">{{ p.price | price }}</span>
          <button class="btn btn-primary btn-sm pizza-add-btn" (click)="customize()">
            <app-icon name="shopping-cart" [size]="15" /> Add to Cart
          </button>
        </div>
      </div>
    </div>
  `,
})
export class PizzaCard {
  readonly pizza = input.required<Pizza>();
  private detail = inject(PizzaDetailService);

  /** Image, name, "Choose size…" and "Add to Cart" all open the pizza panel to pick options first */
  customize() {
    this.detail.open(this.pizza());
  }
}
