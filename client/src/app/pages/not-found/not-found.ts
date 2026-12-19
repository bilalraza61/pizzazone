import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="notfound-page">
      <div class="container notfound-content">
        <div class="notfound-icon-wrap">
          <span class="notfound-emoji">🍕</span>
          <span class="notfound-code">404</span>
        </div>
        <h1>Page Not Found</h1>
        <p>The link may be outdated or the page may have moved. Head back home or take a look at the menu.</p>
        <div class="notfound-actions">
          <a routerLink="/" class="btn btn-primary btn-lg"><app-icon name="home" [size]="18" /> Go to Home</a>
          <a routerLink="/menu" class="btn btn-outline btn-lg"><app-icon name="pizza" [size]="18" /> View Menu</a>
        </div>
      </div>
    </div>
  `,
})
export class NotFoundPage {}
