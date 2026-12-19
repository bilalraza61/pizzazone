import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { PricePipe } from '../../core/format.pipes';
import { FALLBACK_PIZZA_IMG, PIZZA_CATEGORIES } from '../../core/helpers';
import { Pizza } from '../../core/models';
import { Icon } from '../../shared/icon';

interface PizzaForm {
  name: string;
  category: string;
  price: number | null;
  description: string;
  image: string;
  size: string;
  rating: number;
  isVeg: boolean;
  isSpicy: boolean;
  isPopular: boolean;
  isAvailable: boolean;
}

const emptyForm = (): PizzaForm => ({
  name: '', category: 'Classic', price: null, description: '', image: '', size: 'Medium',
  rating: 4.5, isVeg: false, isSpicy: false, isPopular: false, isAvailable: true,
});

@Component({
  selector: 'app-admin-pizzas',
  imports: [FormsModule, Icon, PricePipe],
  templateUrl: './admin-pizzas.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closeModal(); deleteTarget.set(null)' },
})
export class AdminPizzas {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  protected readonly categories = ['All', ...PIZZA_CATEGORIES];
  protected readonly formCategories = PIZZA_CATEGORIES;
  protected readonly fallbackImg = FALLBACK_PIZZA_IMG;

  protected pizzas = signal<Pizza[]>([]);
  protected loading = signal(true);
  protected search = signal('');
  protected selectedCategory = signal('All');

  protected modalOpen = signal(false);
  protected editing = signal<Pizza | null>(null);
  protected form: PizzaForm = emptyForm();
  protected submitting = signal(false);
  protected deleteTarget = signal<Pizza | null>(null);

  protected filtered = computed(() => {
    const term = this.search().toLowerCase();
    const cat = this.selectedCategory();
    return this.pizzas().filter(
      (p) =>
        (p.name.toLowerCase().includes(term) || (p.description || '').toLowerCase().includes(term)) &&
        (cat === 'All' || p.category === cat),
    );
  });

  constructor() {
    this.fetch();
  }

  async fetch() {
    this.loading.set(true);
    try {
      const res = await this.api.pizzas.getAll({ showUnavailable: 'true' });
      this.pizzas.set(res.data || []);
    } catch {
      this.toast.error("Couldn't load pizzas");
    } finally {
      this.loading.set(false);
    }
  }

  isVeg(p: Pizza) { return Boolean(p.isVeg || p.isVegetarian); }

  openAdd() {
    this.editing.set(null);
    this.form = emptyForm();
    this.modalOpen.set(true);
  }

  openEdit(p: Pizza) {
    this.editing.set(p);
    this.form = {
      name: p.name,
      category: p.category || 'Classic',
      price: p.price,
      description: p.description || '',
      image: p.image || '',
      size: p.size || 'Medium',
      rating: p.rating || 4.5,
      isVeg: this.isVeg(p),
      isSpicy: Boolean(p.isSpicy),
      isPopular: Boolean(p.isPopular),
      isAvailable: p.isAvailable !== false,
    };
    this.modalOpen.set(true);
  }

  closeModal() {
    this.modalOpen.set(false);
    this.editing.set(null);
  }

  async submit() {
    const f = this.form;
    if (!f.name.trim() || !f.price || !f.description.trim()) {
      this.toast.error('Name, price & description required');
      return;
    }
    const payload: Partial<Pizza> = {
      ...f,
      price: Number(f.price),
      rating: Number(f.rating) || 4.5,
      isVeg: f.isVeg,
      isVegetarian: f.isVeg,
    };

    this.submitting.set(true);
    try {
      const current = this.editing();
      if (current) {
        const res = await this.api.pizzas.update(current._id, payload);
        this.toast.success('Pizza updated');
        this.pizzas.update((list) => list.map((p) => (p._id === current._id ? res.data : p)));
      } else {
        const res = await this.api.pizzas.create(payload);
        this.toast.success('Pizza added');
        this.pizzas.update((list) => [res.data, ...list]);
      }
      this.closeModal();
    } catch (err) {
      this.toast.error((err as Error).message || 'Save failed');
    } finally {
      this.submitting.set(false);
    }
  }

  async toggleAvailability(p: Pizza) {
    const next = !p.isAvailable;
    try {
      await this.api.pizzas.update(p._id, { isAvailable: next });
      this.toast.success(next ? 'Marked available' : 'Marked sold out');
      this.pizzas.update((list) => list.map((x) => (x._id === p._id ? { ...x, isAvailable: next } : x)));
    } catch (err) {
      this.toast.error((err as Error).message || 'Update failed');
    }
  }

  async confirmDelete() {
    const target = this.deleteTarget();
    if (!target) return;
    try {
      await this.api.pizzas.delete(target._id);
      this.toast.success('Pizza deleted');
      this.pizzas.update((list) => list.filter((p) => p._id !== target._id));
      this.deleteTarget.set(null);
    } catch (err) {
      this.toast.error((err as Error).message || 'Delete failed');
    }
  }
}
