import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ShipmentService } from '../shipment.service';

@Component({
  selector: 'app-authentication',
  templateUrl: './authentication.component.html',
  styleUrls: ['./authentication.component.scss']
})
export class AuthenticationComponent implements OnInit {
  isLoading: boolean;

  constructor(private shipmentService: ShipmentService,
    private route: ActivatedRoute,
    public router: Router,
    ) { }

  ngOnInit(): void {
    this.isLoading = true;
    this.route.queryParams.subscribe(params => {
      this.shipmentService.shipmentParamsSubject.next(params);
      this.router.navigate(['/tracking-ecommerce']);
    })
  }

}
