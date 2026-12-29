import { Component } from '@angular/core'
import { RouterOutlet } from '@angular/router'
import { BackdropComponent } from '@shared/backdrop/backdrop.component'

@Component({
  imports: [BackdropComponent, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
