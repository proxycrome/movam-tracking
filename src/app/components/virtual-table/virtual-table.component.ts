import { ChangeDetectionStrategy, Component, OnInit, Output, Input, OnChanges, SimpleChange } from '@angular/core';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
@Component({
  selector: 'v-table',
  templateUrl: './virtual-table.component.html',
  styleUrls: ['./virtual-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VirtualTableComponent implements OnInit {
  @Input() data: any;

  items = [];

  constructor(public misc: MiscellaneousService) {}

  ngOnInit(): void {
    // console.log(this.data)
  }

  ngOnChanges(change: any) {
    // console.log(change)
    this.items = change.data.currentValue;
  }

  scrolledIndexChange(event) {
    // console.log(event)
  }
}
