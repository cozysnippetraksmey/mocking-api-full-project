import {Component} from '@angular/core';
import {MockingApiCardComponent} from '../../../shared/components/mocking-api-card/mocking-api-card.component';

@Component({
  selector: 'app-mocking-api-page',
  templateUrl: './mocking-api-page.component.html',
  styleUrls: ['./mocking-api-page.component.css'],
  imports: [
    MockingApiCardComponent
  ]
})
export class MockingApiPageComponent {}


