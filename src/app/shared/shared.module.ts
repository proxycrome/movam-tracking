import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TimezonePipe } from '../timezone.pipe';
import { DialogComponent } from '../components/dialog/dialog.component';
import { ChangeBackgroundDir } from 'src/files/c-background.directive';
import { HovFocusDirective } from 'src/files/hover.directive';
import { ExpandDirective } from 'src/files/expand.directive';
import { DirectionsMapDirective } from '../directions-map.directive';
import { TimeService } from '../time.service';
import { BottomSheetComponent } from '../components/bottom-sheet/bottom-sheet.component';
import { AngularMaterialModule } from './angular-material.module';
import { BottomSheetModule } from '../components/bottom-sheet/bottom-sheet.module';
import { ShortenPipe } from 'src/app/shared/shorten.pipe';

@NgModule({
  declarations: [DirectionsMapDirective, ShortenPipe, TimezonePipe, ExpandDirective],
  imports: [CommonModule],
  exports: [
    DirectionsMapDirective,
    BottomSheetModule,
    ShortenPipe,
    TimezonePipe,
    AngularMaterialModule,
    ExpandDirective,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [TimeService],
})
export class SharedModule {}
