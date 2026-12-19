import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './navbar';
import { Footer } from './footer';
import { PizzaDetail } from '../shared/pizza-detail';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, Navbar, Footer, PizzaDetail],
  template: `
    <app-navbar />
    <main class="main-content">
      <router-outlet />
    </main>
    <app-footer />
    <app-pizza-detail />
  `,
  styles: `.main-content { padding-top: 72px; min-height: 100vh; }`,
})
export class MainLayout {}
