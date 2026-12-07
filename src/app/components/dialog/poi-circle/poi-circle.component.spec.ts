import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoiCircleComponent } from './poi-circle.component';

describe('PoiCircleComponent', () => {
  let component: PoiCircleComponent;
  let fixture: ComponentFixture<PoiCircleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PoiCircleComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PoiCircleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
