import { Directive, EventEmitter, ElementRef, HostListener, Input, OnInit, Output, OnChanges } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
  selector: '[expand]',
  host: {
    '(click)': 'onClick()',
  },
})
export class ExpandDirective implements OnInit, OnChanges {
  @Input() autoHeight: boolean = false;
  @Input() opened: boolean = false;
  @Input() disableClose: boolean = false;

  @Output() isOpen: EventEmitter<any> = new EventEmitter();

  constructor(private _el: ElementRef) {}

  ngOnInit() {
    if (this.opened) this.openPanel();
  }

  ngOnChanges(changes: any) {
    if (changes.opened) {
      changes.opened.currentValue ? this.openPanel() : this.closePanel();
    }
  }

  onClick() {
    if (!this.disableClose) {
      let content = this._el.nativeElement.nextElementSibling;
      if (content.style.maxHeight) {
        this.isOpen.emit(false);
        content.style.maxHeight = null;
        this.rotateIcon(false);
      } else {
        content.style.maxHeight = this.autoHeight ? '100%' : content.scrollHeight + 'px';
        this.isOpen.emit(true);
        this.rotateIcon(true);
      }
    }
  }

  openPanel() {
    let content = this._el.nativeElement.nextElementSibling;
    content.style.maxHeight = '100%';
    this.isOpen.emit(true);
    this.rotateIcon(false);
  }

  closePanel() {
    let content = this._el.nativeElement.nextElementSibling;
    if (content.style.maxHeight) {
      this.isOpen.emit(false);
      content.style.maxHeight = null;
      this.rotateIcon(false);
    }
  }

  rotateIcon(opened) {
    let content = this._el.nativeElement.children ? this._el.nativeElement.children[1] : null;
    if (content && content.id) {
      console.log(content);
      content.style.transform = opened ? 'rotate(180deg)' : 'rotate(0deg)';
      content.style.transition = '0.25s';
    }
  }
}
