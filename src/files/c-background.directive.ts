import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[c-background]',
  host: {
    '(mouseenter)': 'onMouseEnter()',
    '(mouseleave)': 'onMouseLeave()',
  },
})
export class ChangeBackgroundDir {
  constructor(private _el: ElementRef) {}
  prevColor: any = '';
  onMouseEnter() {
    this.prevColor = this._el.nativeElement.style.background;
    this._el.nativeElement.style.background = '#fafafa';
    this._el.nativeElement.style.cursor = 'pointer';
  }
  onMouseLeave() {
    this._el.nativeElement.style.background = this.prevColor;
    this._el.nativeElement.style.cursor = 'normal';
  }
}
