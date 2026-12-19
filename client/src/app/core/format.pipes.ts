import { Pipe, PipeTransform } from '@angular/core';
import { formatDate, formatDateTime, formatPrice, getStatusColor } from './helpers';

@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform(value: number | null | undefined) { return formatPrice(value); }
}

@Pipe({ name: 'fmtDate' })
export class FmtDatePipe implements PipeTransform {
  transform(value?: string) { return formatDate(value); }
}

@Pipe({ name: 'dateTime' })
export class DateTimePipe implements PipeTransform {
  transform(value?: string) { return formatDateTime(value); }
}

@Pipe({ name: 'statusClass' })
export class StatusClassPipe implements PipeTransform {
  transform(value?: string) { return getStatusColor(value); }
}
