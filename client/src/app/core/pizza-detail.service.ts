import { Injectable, signal } from '@angular/core';
import { Pizza } from './models';

/** Which pizza (if any) is open in the customization panel */
@Injectable({ providedIn: 'root' })
export class PizzaDetailService {
  readonly pizza = signal<Pizza | null>(null);
  open(pizza: Pizza) { this.pizza.set(pizza); }
  close() { this.pizza.set(null); }
}
