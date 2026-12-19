import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input } from '@angular/core';
import {
  AlertTriangle, ArrowRight, Award, Bike, Calendar, Check, CheckCircle2, ChefHat, ChevronDown, ChevronRight,
  Clock, Download, CreditCard, DollarSign, Edit2, Eye, EyeOff, Facebook, FileText, Flame, Heart, Home, Instagram, LayoutDashboard,
  Leaf, Lock, LogOut, Mail, MapPin, Menu, Minus, Package, Phone, Pizza, Plus, PlusCircle, RefreshCw, Search,
  Send, ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles, Star, Store, Trash2, TrendingUp,
  Truck, Twitter, User, Users, X, createElement, type IconNode,
} from 'lucide';

/** Every icon the app uses, by kebab-case name (keeps the bundle small). */
const ICONS = {
  'alert-triangle': AlertTriangle, 'arrow-right': ArrowRight, award: Award, bike: Bike, calendar: Calendar,
  check: Check, 'check-circle-2': CheckCircle2, 'chef-hat': ChefHat, 'chevron-down': ChevronDown,
  'chevron-right': ChevronRight, clock: Clock, 'credit-card': CreditCard, 'dollar-sign': DollarSign, download: Download, 'edit-2': Edit2, eye: Eye,
  'eye-off': EyeOff, facebook: Facebook, 'file-text': FileText, flame: Flame, heart: Heart, home: Home,
  instagram: Instagram, 'layout-dashboard': LayoutDashboard, leaf: Leaf, lock: Lock, 'log-out': LogOut,
  mail: Mail, 'map-pin': MapPin, menu: Menu, minus: Minus, package: Package, phone: Phone, pizza: Pizza,
  plus: Plus, 'plus-circle': PlusCircle, 'refresh-cw': RefreshCw, search: Search, send: Send,
  'shield-check': ShieldCheck, 'shopping-bag': ShoppingBag, 'shopping-cart': ShoppingCart,
  'sliders-horizontal': SlidersHorizontal, sparkles: Sparkles, star: Star, store: Store, 'trash-2': Trash2,
  'trending-up': TrendingUp, truck: Truck, twitter: Twitter, user: User, users: Users, x: X,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

/**
 * Lucide icon, e.g. <app-icon name="pizza" [size]="20" />.
 * Same props as lucide-react: size, color, fill, strokeWidth.
 */
@Component({
  selector: 'app-icon',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', style: 'display:inline-flex;flex-shrink:0;line-height:0' },
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input<number | string>(24);
  readonly color = input('currentColor');
  readonly fill = input('none');
  readonly strokeWidth = input<number | string>(2);

  private el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    effect(() => {
      const svg = createElement(ICONS[this.name()]);
      svg.setAttribute('width', String(this.size()));
      svg.setAttribute('height', String(this.size()));
      svg.setAttribute('stroke', this.color());
      svg.setAttribute('fill', this.fill());
      svg.setAttribute('stroke-width', String(this.strokeWidth()));
      this.el.replaceChildren(svg);
    });
  }
}
