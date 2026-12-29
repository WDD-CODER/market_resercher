import { TestBed } from '@angular/core/testing'
import { ConfirmDialogComponent } from './confirm-dialog.component'

describe('ConfirmDialogComponent', () => {
  let host: HTMLElement

  function setup() {
    const fixture = TestBed.createComponent(ConfirmDialogComponent)
    host = fixture.nativeElement as HTMLElement
    document.body.appendChild(host)
    fixture.detectChanges()
    const dialog = host.querySelector('dialog')!
    const button = (name: string) =>
      host.querySelector<HTMLButtonElement>(`[data-answer="${name}"]`)!
    return { fixture, dialog, button }
  }

  afterEach(() => host.remove())

  it('resolves true on yes and false on no', async () => {
    const { fixture, dialog, button } = setup()
    const yes = fixture.componentInstance.ask('app.title')
    expect(dialog.open).toBeTrue()
    button('yes').click()
    expect(await yes).toBeTrue()
    expect(dialog.open).toBeFalse()

    const no = fixture.componentInstance.ask('app.title')
    button('no').click()
    expect(await no).toBeFalse()
  })

  it('resolves false when the dialog is cancelled with Esc', async () => {
    const { fixture, dialog } = setup()
    const answer = fixture.componentInstance.ask('app.title')
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    expect(await answer).toBeFalse()
  })
})
