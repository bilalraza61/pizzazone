import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-about',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="about-page">
      <section class="page-hero">
        <div class="container">
          <span class="page-hero-tag">ABOUT PIZZAZONE</span>
          <h1>A Neighborhood Pizzeria, Built for Delivery</h1>
          <p>We combine old-school pizza making with a simple online ordering experience, so a great pie is never more than a few taps away.</p>
        </div>
      </section>

      <!-- Story Section -->
      <section class="section about-story-section">
        <div class="container story-grid">
          <div class="story-content">
            <span class="overline">Our Story</span>
            <h2>Started in Little Italy With One Oven and a Simple Idea</h2>
            <p>PizzaZone began with a straightforward goal: delivery pizza should taste as good as it does straight from the oven. Ordering should be quick, prices should be clear and the food should arrive hot.</p>
            <p>Every batch of dough rests for two full days before it is stretched, which gives the crust its light texture and crisp edge. Our sauce starts with ripe plum tomatoes, and every pizza is finished with whole-milk mozzarella and fresh herbs.</p>

            <div class="story-highlights">
              <div class="highlight-item">
                <div class="hl-icon"><app-icon name="award" [size]="20" /></div>
                <div><strong>Small-Batch Kitchen</strong><span>Prepared fresh throughout the day</span></div>
              </div>
              <div class="highlight-item">
                <div class="hl-icon"><app-icon name="truck" [size]="20" /></div>
                <div><strong>Delivered Hot</strong><span>Insulated bags on every delivery</span></div>
              </div>
            </div>
          </div>

          <div class="story-image-wrap">
            <img src="https://images.unsplash.com/photo-1572552635104-daf938e0aa1f?w=800&q=80" alt="Chef sliding a pizza into the oven" class="story-img" />
            <div class="story-floating-card">
              <app-icon name="chef-hat" [size]="32" class="chef-icon" />
              <div>
                <strong>Experienced Team</strong>
                <p>Pizza makers who know their oven inside out</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Core Values -->
      <section class="section values-section">
        <div class="container">
          <div class="section-header">
            <span class="overline">Our Standards</span>
            <h2>What You Can Count On</h2>
            <p>The commitments behind every order that leaves our kitchen.</p>
          </div>
          <div class="grid-4 values-grid">
            @for (v of values; track v.title) {
              <div class="card value-card">
                <div class="value-icon"><app-icon [name]="v.icon" [size]="28" /></div>
                <h3>{{ v.title }}</h3>
                <p>{{ v.text }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- CTA -->
      <section class="section about-cta-section">
        <div class="container">
          <div class="cta-card">
            <h2>Hungry Yet?</h2>
            <p>Browse classic, cheese, vegetarian, spicy and specialty pizzas, and order in under a minute.</p>
            <div class="cta-buttons">
              <a routerLink="/menu" class="btn btn-primary btn-lg">View the Menu</a>
              <a routerLink="/contact" class="btn btn-secondary btn-lg">Get in Touch</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class AboutPage {
  protected readonly values = [
    { icon: 'sparkles' as const, title: 'Real Ingredients', text: 'Whole-milk mozzarella, ripe tomatoes and fresh herbs. No fillers or substitutes.' },
    { icon: 'heart' as const, title: 'Dough Made In-House', text: 'Mixed by hand from unbleached flour and given time to rest before baking.' },
    { icon: 'shield-check' as const, title: 'Clean Kitchen', text: 'Careful food handling, sealed packaging and contactless delivery on request.' },
    { icon: 'truck' as const, title: 'Reliable Delivery', text: 'Most orders arrive in 30–40 minutes, and you can follow each step online.' },
  ];
}
