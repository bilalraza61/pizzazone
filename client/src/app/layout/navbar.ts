import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { ToastService } from '../core/toast.service';
import { firstName, initial } from '../core/helpers';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './navbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'onScroll()', '(window:resize)': 'onResize()' },
})
export class Navbar {
  protected auth = inject(AuthService);
  protected cart = inject(CartService);
  private toast = inject(ToastService);
  private router = inject(Router);

  protected isOpen = signal(false);
  protected scrolled = signal(false);
  protected readonly firstName = firstName;
  protected readonly initial = initial;

  constructor() {
    // Close the mobile menu whenever the route changes
    const sub = this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.isOpen.set(false));
    inject(DestroyRef).onDestroy(() => {
      sub.unsubscribe();
      document.body.style.overflow = '';
    });

    // Lock page scroll while the mobile menu is open
    effect(() => {
      document.body.style.overflow = this.isOpen() ? 'hidden' : '';
    });
  }

  onScroll() { this.scrolled.set(window.scrollY > 20); }
  onResize() { if (window.innerWidth > 768) this.isOpen.set(false); }

  toggle() { this.isOpen.update((v) => !v); }
  closeMenu() { this.isOpen.set(false); }

  logout() {
    this.auth.logout();
    this.toast.success('Logged out');
    this.closeMenu();
    this.router.navigateByUrl('/');
  }
}
