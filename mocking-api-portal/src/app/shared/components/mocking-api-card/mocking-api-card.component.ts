import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-mocking-api-card',
  templateUrl: './mocking-api-card.component.html',
  styleUrls: ['./mocking-api-card.component.css']
})
export class MockingApiCardComponent {
  @Input() title: string = '';
  @Input() description: string = '';
}
