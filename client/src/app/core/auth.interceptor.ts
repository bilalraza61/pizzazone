import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError, timeout } from 'rxjs';
import { TOKEN_KEY } from './auth.service';

/** Attaches the JWT and turns HTTP failures into a plain Error with the server's message. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem(TOKEN_KEY);
  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    timeout(15000),
    catchError((err: unknown) => {
      const message =
        (err instanceof HttpErrorResponse && (err.error?.message || (err.status === 0 ? 'Cannot reach the server.' : err.message))) ||
        (err instanceof Error && err.message) ||
        'Something went wrong. Please try again.';
      return throwError(() => new Error(message));
    }),
  );
};
