import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SharedService {
  constructor(private router: Router) {}
  reloadComponent() {
    let currentUrl = this.router.url;
    this.router.onSameUrlNavigation = 'reload';
    this.router.navigate([currentUrl], {
      queryParamsHandling: 'preserve',
      skipLocationChange: true,
    });
  }
}
