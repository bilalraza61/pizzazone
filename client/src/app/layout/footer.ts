import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="footer">
      <div class="container">
        <div class="footer-grid">
          <!-- Brand -->
          <div class="footer-brand">
            <a routerLink="/" class="footer-logo">
              <div class="logo-icon"><app-icon name="pizza" [size]="20" /></div>
              <span>Pizza<span class="logo-accent">Zone</span></span>
            </a>
            <p>Fresh, made-to-order pizza from our Little Italy kitchen, delivered across New York or ready for pickup.</p>
            <div class="footer-social">
              <a href="#" aria-label="Facebook"><app-icon name="facebook" [size]="18" /></a>
              <a href="#" aria-label="Instagram"><app-icon name="instagram" [size]="18" /></a>
              <a href="#" aria-label="Twitter"><app-icon name="twitter" [size]="18" /></a>
            </div>
          </div>

          <!-- Quick Links -->
          <div class="footer-col">
            <h4>Explore</h4>
            <ul>
              <li><a routerLink="/">Home</a></li>
              <li><a routerLink="/menu">Menu</a></li>
              <li><a routerLink="/about">About</a></li>
              <li><a routerLink="/contact">Contact</a></li>
              <li><a routerLink="/cart">Cart</a></li>
            </ul>
          </div>

          <!-- Categories -->
          <div class="footer-col">
            <h4>Menu</h4>
            <ul>
              @for (c of categories; track c.value) {
                <li><a routerLink="/menu" [queryParams]="{ category: c.value }">{{ c.label }}</a></li>
              }
            </ul>
          </div>

          <!-- Contact -->
          <div class="footer-col">
            <h4>Visit or Call</h4>
            <ul class="footer-contact">
              <li><app-icon name="map-pin" [size]="15" /><span>123 Mulberry Street, New York, NY 10013</span></li>
              <li><app-icon name="phone" [size]="15" /><span>(212) 555-0147</span></li>
              <li><app-icon name="mail" [size]="15" /><span>hello&#64;pizzazone.com</span></li>
            </ul>
            <div class="footer-hours">
              <strong>Opening Hours</strong>
              <p>Mon – Thu: 11 AM – 11 PM</p>
              <p>Fri – Sun: 11 AM – 1 AM</p>
            </div>
          </div>
        </div>

        <div class="footer-bottom">
          <p>© {{ year }} PizzaZone. All rights reserved.</p>
          <p>Baked fresh in New York City</p>
        </div>
      </div>
    </footer>
  `,
})
export class Footer {
  protected readonly year = new Date().getFullYear();
  protected readonly categories = [
    { value: 'Classic', label: 'Classics' },
    { value: 'Cheese Lovers', label: 'Cheese Lovers' },
    { value: 'Vegetarian', label: 'Vegetarian' },
    { value: 'Spicy', label: 'Spicy' },
    { value: 'Premium', label: 'Premium' },
  ];
}
