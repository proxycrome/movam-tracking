import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { LoadingbarBubbleComponent } from "./loadingbar.component";

@NgModule({
  declarations: [LoadingbarBubbleComponent],
  imports: [CommonModule],
  exports: [LoadingbarBubbleComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class LoadingbarModule {}
