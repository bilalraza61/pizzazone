import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-contact',
  imports: [FormsModule, Icon],
  templateUrl: './contact.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactPage {
  private toast = inject(ToastService);

  protected form = { name: '', email: '', subject: '', message: '' };
  protected submitting = signal(false);
  protected openFaq = signal<number | null>(0);

  protected readonly faqs = [
    { q: 'How long does delivery take?', a: 'Most orders arrive within 30–40 minutes. Busy evenings or bad weather can add a little time, and your order page shows each stage from confirmed to delivered.' },
    { q: 'Do you offer contactless delivery?', a: 'Yes. Add "contactless" in the delivery instructions at checkout and the driver will leave your order at the door and let you know it has arrived.' },
    { q: 'Which payment methods do you accept?', a: 'You can pay by card online at checkout, processed securely by Stripe, or choose cash on delivery and pay the driver.' },
    { q: 'Do you have vegetarian or gluten-free options?', a: 'Every pizza in our Vegetarian category is meat-free. A gluten-free crust is available for any pizza; mention it in the order notes. Please note our kitchen also handles wheat, so we cannot guarantee zero cross-contact.' },
    { q: 'Can I change toppings?', a: 'Simple changes such as removing an ingredient or adding extra cheese can go in the order notes. For larger changes, give us a call and we will do our best.' },
  ];

  toggleFaq(idx: number) {
    this.openFaq.update((cur) => (cur === idx ? null : idx));
  }

  submit() {
    const f = this.form;
    if (!f.name || !f.email || !f.message) {
      this.toast.error('Fill in required fields');
      return;
    }
    this.submitting.set(true);
    // No contact endpoint on the API yet — simulate sending.
    setTimeout(() => {
      this.toast.success('Message sent ✓');
      this.form = { name: '', email: '', subject: '', message: '' };
      this.submitting.set(false);
    }, 800);
  }
}
