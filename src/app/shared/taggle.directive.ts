import { Directive, ElementRef, HostListener, Renderer2 } from '@angular/core';

@Directive({
  selector: 'textarea[appToggle]',
})
export class TaggleDirective {
  constructor(private el: ElementRef, private renderer: Renderer2) {}
  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent) {
    if (event.key === ',') {
      event.preventDefault();
      const textarea = event.target as HTMLTextAreaElement;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const value = textarea.value;
      textarea.value = value.substring(0, start) + '\t' + value.substring(end);
      textarea.selectionStart = textarea.selectionEnd = start + 1;
      console.log(textarea.value);
    }
  }
  @HostListener('textarea') onInput() {
    const textarea = this.el.nativeElement;
    const text = textarea.value;
    this.renderer.setProperty(textarea, 'innerHTML', text.replace(/,/g, '<span class="comma">,</span>'));
  }
}
