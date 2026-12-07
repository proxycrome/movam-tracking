import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MapComponent } from 'src/app/pages/map/map.component';

@Component({
  selector: 'app-poi-circle',
  templateUrl: './poi-circle.component.html',
  styleUrls: ['./poi-circle.component.scss'],
})
export class PoiCircleComponent implements OnInit {
  constructor(public dialogRef: MatDialogRef<MapComponent>, @Inject(MAT_DIALOG_DATA) public data: any) {}

  ngOnInit(): void {}
}
