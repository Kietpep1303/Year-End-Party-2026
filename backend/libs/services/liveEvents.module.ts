import { Global, Injectable, Module } from '@nestjs/common';

// Import rxjs.
import { Observable, Subject } from 'rxjs';

// "Something the screens show has changed." Every module that writes what the display or the control screen shows (participants,
// prizes, settings, draws) calls notifyChanged() after its transaction commits; the draws module listens and sends both screens a
// fresh live state. Keeps the writers free of any dependency on the draws module.
@Injectable()
export class LiveEventsService {
    private readonly changedSubject = new Subject<void>();

    readonly changed$: Observable<void> = this.changedSubject.asObservable();

    notifyChanged(): void {
        this.changedSubject.next();
    }
}

@Global()
@Module({
    providers: [LiveEventsService],
    exports: [LiveEventsService],
})
export class LiveEventsModule {}
