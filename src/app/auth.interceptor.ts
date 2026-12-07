import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment as env } from 'src/environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  token = localStorage.getItem('mov_usr_token');

  snackBarRef: any;
  shipmentToken: any;
  constructor(private snackBar: MatSnackBar) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (window.location.href.includes('?token=')) {
      this.token = decodeURI(window.location.href.split('userToken=')[1].split('&')[0]);
    }
    if (localStorage.getItem('movam_shipmentparams'))
      this.shipmentToken = JSON.parse(localStorage.getItem('movam_shipmentparams')).token;
    if ((this.token || this.shipmentToken) && !request.url.includes('/api/v1/guest/track')) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${
            window.location.href.includes('/tracking-ecommerce') ? this.shipmentToken : this.token
          }`,
        },
      });
    }

    //403 for no token, and 401 for invalid token
    return next.handle(request).pipe(
      //   retry(1),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 || error.status === 404 || error.status === 403 || error.status === 500) {
          if (!this.snackBarRef) {
            this.snackBarRef = this.snackBar.open('An Error Ocurred. ' + error.error.message, 'Close', {
              duration: 1000,
            });
          }
        }
        if (error.status == 401) {
          if (env.SITE_URL === 'test-serv.movam.ng/auth/users') {
            window.location.href = 'https://test-serv.movam.ng/auth/users';
          } else {
            window.location.href = 'https://movam.ng/auth/users';
          }
        }
        return throwError(error.error);
      })
    );
  }
}
