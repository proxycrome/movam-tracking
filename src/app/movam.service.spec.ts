import { TestBed } from '@angular/core/testing';

import { MovamService } from './movam.service';

describe('MovamService', () => {
  let service: MovamService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MovamService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
