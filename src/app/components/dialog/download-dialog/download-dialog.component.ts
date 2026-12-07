import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MapsServices } from 'src/app/maps.services';
@Component({
  selector: 'app-download-dialog',
  templateUrl: './download-dialog.component.html',
  styleUrls: ['./download-dialog.component.scss'],
})
export class DownloadDialogComponent implements OnInit {
  downloadTypes: any = [
    // { id: 'gpx', value: 'GPX', icon: 'file_download' },
    // { id: 'kml', value: 'KML', icon: 'file_download' },
    // { id: 'csv', value: 'CSV', icon: 'file_download' },
    { id: 'xls', value: 'XLS', icon: 'file_download' },
    // { id: 'pdf', value: 'PDF', icon: 'file_download' },
  ];

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    public matDialogRef: MatDialogRef<DownloadDialogComponent>,
    public ms: MapsServices
  ) {}

  ngOnInit(): void {}

  downloadFile(type) {
    console.log('Download Type: ', type);
    this.matDialogRef.close(type);

    // if (this.data.deviceId !== undefined) {
    // 	let postBody: any = {
    // 		deviceId: this.data.deviceId,
    // 		limit: this.data.limit,
    // 		fromDate: this.data.from,
    // 		toDate: this.data.to,
    // 		format: type
    // 	}
    // 	this.ms.backTrackingDownload(postBody)
    // }
  }
}
