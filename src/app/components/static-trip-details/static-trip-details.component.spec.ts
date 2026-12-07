import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaticTripDetailsComponent } from './static-trip-details.component';

describe('StaticTripDetailsComponent', () => {
  let component: StaticTripDetailsComponent;
  let fixture: ComponentFixture<StaticTripDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ StaticTripDetailsComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(StaticTripDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
