import { TestBed } from '@angular/core/testing'
import { SwUpdate, VersionEvent } from '@angular/service-worker'
import { Subject } from 'rxjs'
import { AppUpdateService } from './app-update.service'

describe('AppUpdateService', () => {
  let versions: Subject<VersionEvent>
  let check: jasmine.Spy<() => Promise<boolean>>

  function setup(isEnabled = true) {
    versions = new Subject<VersionEvent>()
    check = jasmine.createSpy<() => Promise<boolean>>('checkForUpdate').and.resolveTo(false)
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SwUpdate,
          useValue: { isEnabled, versionUpdates: versions, checkForUpdate: check },
        },
      ],
    })
    const service = TestBed.inject(AppUpdateService)
    const reload = spyOn(service, 'reload')
    return { service, reload }
  }

  const arrive = () => versions.next({ type: 'VERSION_READY' } as VersionEvent)

  it('never reloads by itself when a version arrives', () => {
    const { reload } = setup()

    arrive()

    expect(reload).not.toHaveBeenCalled()
  })

  it('applies a version that arrived earlier', async () => {
    const { service, reload } = setup()
    arrive()

    await service.apply(() => true)

    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('applies a version found by asking', async () => {
    const { service, reload } = setup()
    check.and.resolveTo(true)

    await service.apply(() => true)

    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('does not reload when the list was left while asking', async () => {
    const { service, reload } = setup()
    check.and.resolveTo(true)

    await service.apply(() => false)

    expect(reload).not.toHaveBeenCalled()
  })

  it('does nothing without a new version or without a connection', async () => {
    const { service, reload } = setup()
    await service.apply(() => true)
    check.and.rejectWith(new Error('offline'))
    await service.apply(() => true)

    expect(reload).not.toHaveBeenCalled()
  })

  it('does nothing where no app files are kept', async () => {
    const { service, reload } = setup(false)

    await service.apply(() => true)

    expect(check).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })
})
