import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-poi-dialog',
  templateUrl: './poi-dialog.component.html',
  styleUrls: ['./poi-dialog.component.scss'],
})
export class PoiDialogComponent implements OnInit {
  types: any = [
    { type: 'circle', icon: 'panorama_fish_eye' },
    { type: 'polygon', icon: 'change_history' },
  ];

  constructor(@Inject(MAT_DIALOG_DATA) public data: any) {}

  ngOnInit(): void {}
}
