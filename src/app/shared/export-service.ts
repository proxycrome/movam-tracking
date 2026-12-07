import { BehaviorSubject } from 'rxjs';
import { Workbook, Worksheet } from 'exceljs';
import * as fs from 'file-saver';
import { base64Logo } from './utils';
import { getCurrentDate } from './_helperFuctions';

export class ExportExcelService {
  _rawData: any = [];
  isDownloadingBSubject: BehaviorSubject<boolean> = new BehaviorSubject(false);

  constructor() {}

  setTripInfoHeaders(worksheet, info) {
    // Helper function to set cell properties
    const setCellProperties = (cell, value) => {
      cell.value = value;
      cell.font = {
        size: 14,
        color: { argb: '0000' },
        bold: true,
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    };

    // Trip Details Headers
    setCellProperties(worksheet.getCell('B6'), 'Trip ID:');
    setCellProperties(worksheet.getCell('B7'), 'Trip Type:');
    setCellProperties(worksheet.getCell('B8'), 'Status:');
    setCellProperties(worksheet.getCell('B9'), 'Driver Name:');
    setCellProperties(worksheet.getCell('B10'), 'Driver Phone:');
    setCellProperties(worksheet.getCell('B11'), 'Vehicle Reg. Number:');
    setCellProperties(worksheet.getCell('B12'), 'Created At:');
    setCellProperties(worksheet.getCell('B13'), 'Total Time Travelled:');
    setCellProperties(worksheet.getCell('B14'), 'Estimated Journey Time:');
    setCellProperties(worksheet.getCell('B15'), 'Total Estimated Distance:');
    setCellProperties(worksheet.getCell('B16'), 'Estimated Distance:');
    setCellProperties(worksheet.getCell('B17'), 'Time Stamp:');

    //Trip Details Info

    setCellProperties(worksheet.getCell('C6'), info?.tripId);
    setCellProperties(worksheet.getCell('C7'), info?.tripType);
    setCellProperties(worksheet.getCell('C8'), info?.status);
    setCellProperties(worksheet.getCell('C9'), info?.driverInfo?.name);
    setCellProperties(worksheet.getCell('C10'), info?.driverInfo?.phoneNumber);
    setCellProperties(worksheet.getCell('C11'), info?.vehicle);
    setCellProperties(worksheet.getCell('C12'), info?.createdAt);
    setCellProperties(worksheet.getCell('C13'), info?.totalTimeTraveled);
    setCellProperties(worksheet.getCell('C14'), info?.estimatedJourney);
    setCellProperties(worksheet.getCell('C15'), info?.totalEstimatedDistance);
    setCellProperties(worksheet.getCell('C16'), info?.estimatedDistance);
    setCellProperties(worksheet.getCell('C17'), `${getCurrentDate().date} - ${getCurrentDate().time}`);
  }

  exportExcel(excelData: any, option?: excelOptions) {
    //Create a workbook with a worksheet

    const workbook = new Workbook();

    const worksheet = workbook.addWorksheet(excelData.title);
    const newworksheet: Worksheet = workbook.getWorksheet(excelData.title);

    //Logo
    const logoFile = workbook.addImage({
      base64: base64Logo,
      extension: 'png',
    });
    this.setTripInfoHeaders(worksheet, excelData?.details);

    worksheet.mergeCells('A1:B4');
    worksheet.addImage(logoFile, {
      tl: { col: 0.2, row: 0.2 },
      ext: { width: 224, height: 73.7 },
    });

    //Title, Header & Data
    const title = excelData.title;
    const fileName = excelData.fileName;
    const header = excelData.headers;
    const data = excelData.data;

    //Blank Row
    worksheet.addRow([]);

    //Adding Header Row
    const headerRow = worksheet.addRow(header);
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '223040' },
        bgColor: { argb: '' },
      };
      cell.font = {
        bold: true,
        color: { argb: 'FFFFFF' },
        size: 14,
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    //Setting cell data
    data.forEach((d: any) => {
      const row = worksheet.addRow(d);
      row.eachCell((cell) => {
        cell.font = {
          size: 14,
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });
    });

    worksheet.addRow([]);

    //Add Auto resize column function
    newworksheet.columns.forEach((column: any) => {
      let maxLength = 0;
      column['eachCell']({ includeEmpty: true }, (cell: any) => {
        const columnLength = cell.value ? cell.value.toString().length : 10;
        if (columnLength > maxLength) {
          maxLength = columnLength;
        }
      });
      column.width = maxLength < 10 ? 10 : maxLength;
    });
    if (option) {
      this.useOptions(worksheet, option);
    }

    //Freeze pane
    worksheet.views = [
      {
        state: 'frozen',
        xSplit: 2,
        ySplit: 19,
        topLeftCell: 'C20',
        activeCell: 'B1',
      },
    ];

    //Generate & Save Excel File
    workbook.xlsx.writeBuffer().then((data) => {
      const blob = new Blob([data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      fs.saveAs(blob, fileName + '.xlsx');
    });
  }
  useOptions(worksheet: Worksheet, options: excelOptions) {
    if (options.adjustColums) {
      for (const column of options.adjustColums) {
        worksheet.getColumn(column.columnNumber).width = column.columWidth;
      }
    }
  }
}
export interface excelOptions {
  adjustColums: IAdjustColumns[];
}
interface IAdjustColumns {
  columnNumber: number;
  columWidth: number;
}
