import {
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  SimpleChange,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { SelectionModel } from '@angular/cdk/collections';
import { ObservableInput, throwError } from 'rxjs';
import { filter, catchError } from 'rxjs/operators';
import { currentDateHypened } from 'src/app/shared/_helperFuctions';
import { ExportExcelService } from 'src/app/shared/export-service';
import { TimezonePipe } from 'src/app/timezone.pipe';
import { MatMenuTrigger } from '@angular/material/menu';

@Component({
  selector: 'app-custom-table',
  templateUrl: './custom-table.component.html',
  styleUrls: ['./custom-table.component.scss'],
})
export class CustomTableComponent implements OnInit, OnDestroy {
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatMenuTrigger) menuTrigger: MatMenuTrigger;
  @Input() _data: any;
  @Input() columnMap: { [key: string]: string };
  @Input() actions: ActionConfig[] = [];
  @Input() displayedColumns: string[];
  @Input() placeholder: string;
  @Input() tableName: string;
  @Input() filterTemp: TemplateRef<HTMLElement>;
  @Input() exportFileName: string;
  @Input() exportTitle: string;
  @Input() columnOption: any;
  @Input() applyLoading: boolean;
  @Input() constructedObectForExport: any;
  @Output() closeMenu: EventEmitter<MatMenuTrigger> = new EventEmitter();
  @Output() searchEvent: EventEmitter<string> = new EventEmitter();
  @Output() refreshEvent: EventEmitter<any> = new EventEmitter();
  selectedItems: any[] = [];
  pageSize: number = 10;
  currentPage = 0;
  itemDetails: any;
  search: string = '';
  @Input() filterOptions: ActionConfig[] = [{ label: 'Name', handler: (element) => {} }];
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  public selection = new SelectionModel(true, []);

  constructor(public timezonePipe: TimezonePipe) {}
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.closeMenu.emit(this.menuTrigger);
  }
  ngOnInit(): void {
    if (!this.displayedColumns.includes('Actions')) {
      this.displayedColumns.push('Actions');
    }
  }
  ngOnChanges(changes: SimpleChange) {
    if (changes['_data']) {
      this.dataSource = new MatTableDataSource(this._data);
      this.dataSource.paginator = this.paginator;
    }
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;

    return numSelected === numRows;
  }

  masterToggle() {
    if (this.isAllSelected()) {
      this.selection.clear();
      return;
    }

    this.selection.select(...this.dataSource.filteredData);
  }
  itemSelection(element) {
    this.selection.toggle(element);
  }

  checkboxLabel(row?: any): string {
    if (!row) {
      return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
    }
    return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${row.position + 1}`;
  }
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  pageChanged(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
  }

  onApplySearch(): void {
    this.searchEvent.emit(this.search);
  }

  onRefresh(): void {
    this.refreshEvent.emit();
    this.search = '';
  }

  getPropertyByPath(obj: any, path: string): any {
    return path.split('.').reduce((acc, part) => acc && acc[part], obj);
  }
  hasActionConfig(element: any): boolean {
    return element.hasOwnProperty('actionConfigs');
  }
  exportData() {
    const edata: any = [];
    const _rawData: any = [];
    const fileName = `${this.exportFileName}${currentDateHypened().date}`;
    const udt: any = {
      data: [],
    };

    this.selection.selected.forEach((item: any, id: number) => {
      udt.data.push(this.constructedObectForExport(item, id));
    });

    edata.push(udt);
    edata[0].data.forEach((row: any) => {
      _rawData.push(Object.values(row));
    });

    const reportData = {
      title: this.exportTitle,
      fileName: fileName,
      data: _rawData,
      headers: Object.keys(udt.data[0]),
    };
    const exportService = new ExportExcelService();
    exportService.exportExcel(reportData, {
      adjustColums: this.columnOption,
    });
  }
  convertString(input) {
    if (input === 'in_progress') {
      return 'In Progress';
    } else {
      return input;
    }
  }
  ngOnDestroy(): void {}
}

export interface ActionConfig {
  label: string;
  handler: (element: any) => void;
}
