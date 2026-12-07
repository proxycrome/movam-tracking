import { excelOptions } from './model';
import { Injectable } from '@angular/core';
import { Workbook, Worksheet } from 'exceljs';
import * as fs from 'file-saver';
import { BehaviorSubject, Subject } from 'rxjs';
import { getCurrentDate } from './_helperFuctions';
import { MiscellaneousService } from '../miscellaneous.service';
import { TimezonePipe } from '../timezone.pipe';
var moment = require('moment-timezone');
@Injectable({
  providedIn: 'root',
})
export class ExportExcelService {
  _currDate = getCurrentDate;
  fileName: string;
  _rawData: any = [];
  isDownloadingBSubject: BehaviorSubject<boolean> = new BehaviorSubject(false);

  constructor(public misc: MiscellaneousService, private timezonePipe: TimezonePipe) {}

  exportExcel(
    excelData,
    option?: excelOptions,
    addressCell?: number,
    customStatus?: any,
    opt?: any,
    nightRange?: any,
    isBckTrack?: boolean,
    selectedVehicleData?: any
  ) {
    //Create a workbook with a worksheet
    const workbook = new Workbook();

    const worksheet = workbook.addWorksheet(excelData.title);
    const newworksheet: Worksheet = workbook.getWorksheet(excelData.title);

    //Title, Header & Data
    const title = excelData.title;
    const fileName = excelData.fileName;
    const header = excelData.headers;
    const data = excelData.data;

    //Add Row and formatting
    worksheet.mergeCells('C1', 'F4');
    let titleRow = worksheet.getCell('C1');
    titleRow.value = title;
    titleRow.font = {
      name: 'Avenir Next',
      size: 16,
      underline: 'single',
      bold: true,
      color: { argb: '0085A3' },
    };
    titleRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Time stamp
    worksheet.mergeCells('  C5:F6');
    if (nightRange) {
      worksheet.mergeCells('C7:F8');
    }
    let dateCell = worksheet.getCell('C5');
    let nightRangeCell = worksheet.getCell('C7');
    if (nightRange) {
      nightRangeCell.value = `${nightRange.title}: Start: ${nightRange.nightStart} - End: ${nightRange.nightEnd}`;
    }
    if (opt) {
      dateCell.value = `${opt.title}: ${opt.from} - ${opt.to}`;
    } else {
      dateCell.value = `Time Stamp: ${this._currDate().date} - ${this._currDate().time}`;
    }

    if (nightRange) {
      dateCell.font = {
        name: 'Avenir Next',
        size: 14,
        bold: true,
      };
      dateCell.alignment = { vertical: 'middle', horizontal: 'left' };
    } else {
      dateCell.font = {
        name: 'Avenir Next',
        size: 14,
        bold: true,
      };
      dateCell.alignment = { vertical: 'middle', horizontal: 'center' };
    }
    if (isBckTrack) {
      let vehicle = worksheet.getCell('B2');
      let period = worksheet.getCell('B3');
      let average_speed = worksheet.getCell('B4');
      let total_distance = worksheet.getCell('B5');
      let driver_name = worksheet.getCell('B6');
      let driver_Phone_no = worksheet.getCell('B7');
      let zone = worksheet.getCell('B8');
      let sub_zone = worksheet.getCell('B9');

      this.setBckFontStyle(
        vehicle,
        period,
        average_speed,
        total_distance,
        driver_name,
        driver_Phone_no,
        zone,
        sub_zone
      );
      vehicle.value = `Vehicle: ${selectedVehicleData.data.name}`;
      period.value = `Period: ${this.timezonePipe.transform(selectedVehicleData.from)} - ${this.timezonePipe.transform(
        selectedVehicleData.to
      )}`;
      average_speed.value = `Max Speed: ${selectedVehicleData.maxSpeed} ${
        this.misc.defaultSettings.distance === 'miles' ? 'mph' : 'kmph'
      }`;
      total_distance.value = `Total Distance: ${this.misc.distanceConverter(selectedVehicleData.totalDistance)} ${
        this.misc.defaultSettings.distance === 'miles' ? 'Miles' : 'Km'
      }`;
      driver_name.value = `Driver Name: ${selectedVehicleData.driverObj.name}`;
      driver_Phone_no.value = `Driver Mobile: ${selectedVehicleData.driverObj.mobile}`;
      zone.value = `Zone: ${selectedVehicleData?.device?.zone ? selectedVehicleData?.device?.zone?.labelType : ''}`;
      sub_zone.value = `Sub-Zone: ${
        selectedVehicleData?.device?.zone && selectedVehicleData?.device?.zone?.labelSubTypes?.length > 0
          ? selectedVehicleData?.device?.zone?.labelSubTypes.map((item: any) => item.labelSubType).join(', ')
          : ''
      }`;
    }
    nightRangeCell.font = {
      name: 'Avenir Next',
      size: 14,
      bold: true,
    };
    nightRangeCell.alignment = { vertical: 'middle', horizontal: 'left' };

    //Blank Row
    worksheet.addRow([]);

    //Adding Header Row
    let headerRow = worksheet.addRow(header);
    headerRow.eachCell((cell, number) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'ffff00' },
        bgColor: { argb: '' },
      };
      cell.font = {
        bold: true,
        color: { argb: '0000' },
        size: 14,
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    //Setting cell data
    data.forEach((d, i) => {
      let row = worksheet.addRow(d);
      row.eachCell((cell, number) => {
        cell.font = {
          size: 14,
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });
      if (addressCell) {
        this.setAddressColumn(row, addressCell);
      }
      if (customStatus) {
        this.setCustomStatus(row, customStatus.number);
      }
    });

    worksheet.addRow([]);

    //Add Auto resize column function
    newworksheet.columns.forEach(function (column, i) {
      var maxLength = 0;
      column['eachCell']({ includeEmpty: true }, function (cell) {
        var columnLength = cell.value ? cell.value.toString().length : 10;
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
    if (excelData.title === 'Backtracking') {
      worksheet.views = [{ state: 'frozen', xSplit: 2, ySplit: 11, topLeftCell: 'C12', activeCell: 'A1' }];
    } else if (excelData.title === 'NIGHT DRIVING REPORT') {
      worksheet.views = [{ state: 'frozen', xSplit: 2, ySplit: 10, topLeftCell: 'C11', activeCell: 'A1' }];
    } else {
      worksheet.views = [{ state: 'frozen', xSplit: 2, ySplit: 9, topLeftCell: 'C10', activeCell: 'A1' }];
    }

    //Generate & Save Excel File
    workbook.xlsx.writeBuffer().then((data) => {
      let blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      fs.saveAs(blob, fileName + '.xlsx');
    });
  }
  useOptions(worksheet: Worksheet, options: excelOptions) {
    if (options.adjustColums) {
      for (let column of options.adjustColums) {
        worksheet.getColumn(column.columnNumber).width = column.columWidth;
      }
    }
  }
  setAddressColumn(row: any, cellNumber: number) {
    let address = row.getCell(cellNumber);
    let cellValue: any = address.value;
    cellValue = cellValue.split(' - ');
    let addr = cellValue[0];
    let lat = cellValue[1];
    let lon = cellValue[2];
    address.value = {
      text: `${addr}`,
      hyperlink: `https://maps.google.com/?q=${lat},${lon}`,
    };
    address.font = {
      color: { argb: '0000ff' },
      underline: 'single',
      size: 14,
    };
  }
  setBckFontStyle(vehicle, period, average_speed, total_distance, driver_name, driver_Phone_no, zone, sub_zone) {
    vehicle.font = {
      name: 'Avenir Next',
      size: 12,
      bold: true,
    };
    period.font = {
      name: 'Avenir Next',
      size: 12,
      bold: true,
    };
    average_speed.font = {
      name: 'Avenir Next',
      size: 12,
      bold: true,
    };
    total_distance.font = {
      name: 'Avenir Next',
      size: 12,
      bold: true,
    };
    driver_name.font = {
      name: 'Avenir Next',
      size: 12,
      bold: true,
    };
    driver_Phone_no.font = {
      name: 'Avenir Next',
      size: 12,
      bold: true,
    };
    zone.font = {
      name: 'Avenir Next',
      size: 12,
      bold: true,
    };
    sub_zone.font = {
      name: 'Avenir Next',
      size: 12,
      bold: true,
    };
  }
  setCustomStatus(row: any, cellNumber: number) {
    let status = row.getCell(cellNumber);
    let fgColor = '000';
    if (status.value == 'Running') {
      fgColor = '047804';
    } else if (status.value == 'Parked') {
      fgColor = '0546a1';
    } else if (status.value == 'Idle') {
      fgColor = 'f6ce73';
    } else if (status.value == 'Conn. lost') {
      fgColor = 'ff0000';
    } else {
      fgColor = '000';
    }
    status.font = {
      size: 14,
      color: {
        argb: fgColor,
      },
    };
  }

  setReportInfoHeaders(worksheet) {
    //Driver Headers
    let reportType = worksheet.getCell('B2');
    reportType.value = 'Report Type:';
    let regNo = worksheet.getCell('B3');
    regNo.value = 'Vehicle Reg No:';
    let period = worksheet.getCell('B4');
    period.value = 'Period:';
    let name = worksheet.getCell('B5');
    name.value = 'Driver Name:';
    let phone = worksheet.getCell('B6');
    phone.value = 'Driver Phone No:';
    let report = worksheet.getCell('C2');
    report.value = 'Idle Report';

    reportType.font = {
      size: 14,
      color: { argb: '0000' },
      bold: true,
    };
    reportType.alignment = { vertical: 'middle', horizontal: 'center' };
    regNo.font = {
      size: 14,
      color: { argb: '0000' },
      bold: true,
    };
    regNo.alignment = { vertical: 'middle', horizontal: 'center' };
    period.font = {
      size: 14,
      color: { argb: '0000' },
      bold: true,
    };
    period.alignment = { vertical: 'middle', horizontal: 'center' };
    name.font = {
      size: 14,
      color: { argb: '0000' },
      bold: true,
    };
    name.alignment = { vertical: 'middle', horizontal: 'center' };
    phone.font = {
      size: 14,
      color: { argb: '0000' },
      bold: true,
    };
    phone.alignment = { vertical: 'middle', horizontal: 'center' };
    report.font = {
      size: 14,
      color: { argb: '0000' },
    };
    report.alignment = { vertical: 'middle', horizontal: 'center' };
  }
  setReportDetails(worksheet, info) {
    //Driver Headers
    let name = worksheet.getCell('C5');
    name.value = info?.name;
    let phone = worksheet.getCell('C6');
    phone.value = info?.mobile;
    name.font = {
      size: 14,
      color: { argb: '0000' },
    };
    name.alignment = { vertical: 'middle', horizontal: 'center' };
    phone.font = {
      size: 14,
      color: { argb: '0000' },
    };
    phone.alignment = { vertical: 'middle', horizontal: 'center' };
  }

  exportReportsExcel(excelData, option?: excelOptions, addressCell?: number, customStatus?: any, opt?: any) {
    //Create a workbook with a worksheet
    const workbook = new Workbook();
    let worksheet: Worksheet;
    let newworksheet: Worksheet;
    const worksheetData = {};
    for (let veh of excelData.vehicles) {
      if (veh) {
        const worksheetName = veh.driverDetails.vehicleNo;
        worksheet = workbook.addWorksheet(veh.driverDetails.vehicleNo);
        newworksheet = workbook.getWorksheet(veh.driverDetails.vehicleNo);

        //Title, Header & Data
        this.fileName = excelData.fileName;
        const header = excelData.headers;

        this.setReportInfoHeaders(worksheet);
        this.setReportDetails(worksheet, veh.driverRecord.driver);

        //Add Row and formatting
        let titleRow = worksheet.getCell('C3');
        titleRow.value = veh.driverDetails.vehicleNo;
        titleRow.font = {
          name: 'Avenir Next',
          size: 14,
          color: { argb: '0000' },
        };
        titleRow.alignment = { vertical: 'middle', horizontal: 'center' };

        // Time stamp
        worksheet.mergeCells('C4:D4');
        let dateCell = worksheet.getCell('C4');

        if (opt) {
          dateCell.value = `${opt.from} - ${opt.to}`;
        } else {
          dateCell.value = `Time Stamp: ${this._currDate().date} - ${this._currDate().time}`;
        }

        dateCell.font = {
          name: 'Avenir Next',
          size: 14,
        };
        dateCell.alignment = { vertical: 'middle', horizontal: 'center' };

        //Blank Row
        worksheet.addRow([]);

        //Adding Header Row
        let headerRow = worksheet.addRow(header);
        headerRow.eachCell((cell, number) => {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'ffff00' },
            bgColor: { argb: '' },
          };
          cell.font = {
            bold: true,
            color: { argb: '0000' },
            size: 14,
          };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        });

        //Setting cell data
        if (!worksheetData[worksheetName]) {
          worksheetData[worksheetName] = [];
        }
        veh?.comp?.forEach((row: any) => {
          worksheetData[worksheetName].push(Object.values(row));
        });
        const rawDataForWorksheet = worksheetData[worksheetName];
        rawDataForWorksheet.forEach((d, i) => {
          let row = worksheet.addRow(d);
          row.eachCell((cell, number) => {
            cell.font = {
              size: 14,
            };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          });
          if (addressCell) {
            this.setAddressColumn(row, addressCell);
          }
          if (customStatus) {
            this.setCustomStatus(row, customStatus.number);
          }
        });

        worksheet.addRow([]);

        //Add Auto resize column function
        newworksheet.columns.forEach(function (column, i) {
          var maxLength = 0;
          column['eachCell']({ includeEmpty: true }, function (cell) {
            var columnLength = cell.value ? cell.value.toString().length : 10;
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
        worksheet.views = [{ state: 'frozen', xSplit: 2, ySplit: 8, topLeftCell: 'C9', activeCell: 'A1' }];
      }
    }

    //Generate & Save Excel File
    workbook.xlsx.writeBuffer().then((data) => {
      let blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      fs.saveAs(blob, this.fileName + '.xlsx');
    });
  }
}
