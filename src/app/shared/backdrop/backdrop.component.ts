import { ChangeDetectionStrategy, Component } from '@angular/core'

/* Outlines of everyday work things, each drawn in a box of 64 by 64. */
const THINGS = {
  clock: 'M32 5a27 27 0 1 0 .1 0M32 16v17l11 7',
  page: 'M14 4h26l12 12v44H14ZM40 4v12h12M23 29h20M23 39h20M23 49h11',
  pencil: 'm8 56 4-16L44 8l12 12-32 32ZM37 15l12 12',
  key: 'M19 18a14 14 0 1 0 .1 0M33 32h27v10M50 32v7',
  letter: 'M4 13h56v38H4ZM7 18l25 19 25-19',
  calendar: 'M6 11h52v46H6ZM6 25h52M20 4v13M44 4v13',
  phone: 'M14 4h32v56H14ZM26 51h8',
  cup: 'M8 22h38v18a14 14 0 0 1-14 14H22A14 14 0 0 1 8 40ZM46 27h5a8 8 0 0 1 0 16h-6M20 6v8M33 6v8',
}

interface Placed {
  thing: keyof typeof THINGS
  x: number
  y: number
  turn: number
}

const place = (thing: keyof typeof THINGS, x: number, y: number, turn = 0): Placed => ({
  thing,
  x,
  y,
  turn,
})

/** The quiet work background behind every page; it stands at the two sides only and never moves. */
@Component({
  selector: 'app-backdrop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (side of sides; track $index) {
      <svg width="210" height="1280" viewBox="0 0 210 1280">
        @for (item of side; track item.thing) {
          <path
            [attr.d]="things[item.thing]"
            [attr.transform]="
              'translate(' + item.x + ' ' + item.y + ') rotate(' + item.turn + ' 32 32)'
            "
          />
        }
      </svg>
    }
  `,
  styleUrl: './backdrop.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class BackdropComponent {
  readonly things = THINGS
  readonly sides: Placed[][] = [
    [
      place('clock', 22, 130),
      place('page', 118, 235, 10),
      place('pencil', 16, 330),
      place('key', 112, 440, -14),
      place('letter', 14, 540, -8),
      place('calendar', 116, 680, 9),
      place('phone', 26, 810, -12),
      place('cup', 112, 950, 6),
    ],
    [
      place('phone', 128, 120, 12),
      place('calendar', 20, 215, -10),
      place('letter', 118, 330, 8),
      place('cup', 14, 430, -8),
      place('key', 120, 540, 14),
      place('page', 26, 690, 8),
      place('clock', 122, 830),
      place('pencil', 20, 960),
    ],
  ]
}
