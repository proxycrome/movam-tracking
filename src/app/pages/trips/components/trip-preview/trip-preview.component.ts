import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ITripsDetails } from 'src/app/shared/model';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { formatDate } from 'src/app/shared/_helperFuctions';
import saveAs from 'file-saver';

@Component({
  selector: 'app-trip-preview',
  templateUrl: './trip-preview.component.html',
  styleUrls: ['./trip-preview.component.scss'],
})
export class TripPreviewComponent implements OnInit {
  @Input('singleTrip') singleTrip: ITripsDetails;
  @Output() dismiss: EventEmitter<boolean> = new EventEmitter();
  constructor() {}

  ngOnInit(): void {}

  generatePdf(): void {
    const filename = this.singleTrip.name;
    html2canvas(document.getElementById('trip-content')).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('portrait', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight() - 14;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      this.addFooter(pdf);
      pdf.save(`${filename}.pdf`);
    });
    this.dismiss.emit(false);
  }

  addFooter(pdf: jsPDF) {
    const totalPages = pdf.internal.pages;
    const currentDate = new Date();
    const formattedDate = formatDate(currentDate);
    const dateString = `${formattedDate} ${currentDate.toLocaleTimeString()}`;

    pdf.setFontSize(12); // Set the font size for the footer text

    for (let i = 1; i <= totalPages.length; i++) {
      pdf.setPage(i);
      pdf.text('movam.ng', 10, pdf.internal.pageSize.getHeight() - 8);
      pdf.text(
        `Printed on: ${dateString}`,
        pdf.internal.pageSize.getWidth() - 10,
        pdf.internal.pageSize.getHeight() - 8,
        { align: 'right' }
      );
    }
  }
}
