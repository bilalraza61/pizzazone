import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards';
import { MainLayout } from './layout/main-layout';

export const routes: Routes = [
  // Storefront (navbar + footer)
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', loadComponent: () => import('./pages/home/home').then((m) => m.HomePage), title: 'PizzaZone — Hot Fresh Pizza Delivered' },
      { path: 'menu', loadComponent: () => import('./pages/menu/menu').then((m) => m.MenuPage), title: 'Menu — PizzaZone' },
      { path: 'about', loadComponent: () => import('./pages/about/about').then((m) => m.AboutPage), title: 'About — PizzaZone' },
      { path: 'contact', loadComponent: () => import('./pages/contact/contact').then((m) => m.ContactPage), title: 'Contact — PizzaZone' },
      { path: 'cart', loadComponent: () => import('./pages/cart/cart').then((m) => m.CartPage), title: 'Cart — PizzaZone' },

      // Logged-in customers
      { path: 'checkout', canActivate: [authGuard], loadComponent: () => import('./pages/checkout/checkout').then((m) => m.CheckoutPage), title: 'Checkout — PizzaZone' },
      { path: 'order-confirmation/:id', canActivate: [authGuard], loadComponent: () => import('./pages/order-confirmation/order-confirmation').then((m) => m.OrderConfirmationPage), title: 'Order Confirmed — PizzaZone' },
      { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.DashboardPage), title: 'My Dashboard — PizzaZone' },
      { path: 'orders', redirectTo: 'dashboard' },
    ],
  },

  // Auth (full-screen, no navbar)
  { path: 'login', loadComponent: () => import('./pages/auth/login').then((m) => m.LoginPage), title: 'Sign In — PizzaZone' },
  { path: 'register', loadComponent: () => import('./pages/auth/register').then((m) => m.RegisterPage), title: 'Create Account — PizzaZone' },

  // Admin sign-in: email and password only (no Google)
  { path: 'admin/login', loadComponent: () => import('./pages/auth/login').then((m) => m.LoginPage), data: { admin: true }, title: 'Admin Sign In — PizzaZone' },

  // Admin portal
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/admin/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', loadComponent: () => import('./pages/admin/admin-dashboard').then((m) => m.AdminDashboard), title: 'Admin — PizzaZone' },
      { path: 'pizzas', loadComponent: () => import('./pages/admin/admin-pizzas').then((m) => m.AdminPizzas), title: 'Manage Pizzas — PizzaZone' },
      { path: 'orders', loadComponent: () => import('./pages/admin/admin-orders').then((m) => m.AdminOrders), title: 'Manage Orders — PizzaZone' },
      { path: 'toppings', loadComponent: () => import('./pages/admin/admin-toppings').then((m) => m.AdminToppings), title: 'Toppings — PizzaZone' },
      { path: 'users', loadComponent: () => import('./pages/admin/admin-users').then((m) => m.AdminUsers), title: 'Customers — PizzaZone' },
    ],
  },

  // 404 (inside storefront layout)
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '**', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundPage), title: 'Page Not Found — PizzaZone' },
    ],
  },
];
