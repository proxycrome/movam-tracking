import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-dialog',
  templateUrl: './dialog.component.html',
  styleUrls: ['./dialog.component.scss'],
})
export class DialogComponent implements OnInit {
  public name = new FormControl('', [Validators.required]);

  constructor(public dialog: MatDialogRef<DialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any) {}

  val: boolean;
  ngOnInit(): void {
    this.responsiveDesign();
    //		console.log(this.data)
  }

  mobileDevice: boolean;
  tabDevice: boolean;

  responsiveDesign() {
    if (window.innerWidth < 600) {
      this.mobileDevice = true;
      this.tabDevice = false;
    } else if (window.innerWidth < 960) {
      this.tabDevice = true;
      this.mobileDevice = false;
    } else {
      this.tabDevice = false;
      this.mobileDevice = false;
    }
  }

  success() {
    this.val = true;
    this.dialog.close(this.val);
  }

  group() {
    this.dialog.close(this.name.value);
  }
}
