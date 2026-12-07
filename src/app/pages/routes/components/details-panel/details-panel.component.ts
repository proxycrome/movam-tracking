import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { MatDrawer } from '@angular/material/sidenav';
import { NavigationExtras, Router } from '@angular/router';

@Component({
  selector: 'app-details-panel',
  templateUrl: './details-panel.component.html',
  styleUrls: ['./details-panel.component.scss'],
})
export class DetailsPanelComponent implements OnInit {
  @ViewChild('drawer') drawer: MatDrawer;
  @Input() data: any;
  constructor(private router: Router) {}

  ngOnInit(): void {}

  toggleDrawer() {
    this.drawer.toggle();
  }
  gotoToRoute(): void {
    const queryParams: NavigationExtras = {
      queryParams: {
        id: this.data?._id,
      },
    };

    this.router.navigate(['/routes/create'], queryParams);
  }
}
