import { type BootstrapTorEvent } from '@suite/desktop-app-api';
import { mock } from '@trezor/dependency-injection';

import { type TorBootstrapProgressDeps, createTorBootstrapProgress } from './createTorBootstrapProgress';

const setup = () => {
    const on = mock();
    const dispatch = mock();
    const deps: TorBootstrapProgressDeps = { desktopApi: { on }, dispatch };
    const torBootstrapProgress = createTorBootstrapProgress(deps);
    const emit = (event: BootstrapTorEvent) => on.mock.calls[0][1](event);
    const emitProgress = (current: number, total: number) =>
        emit({ type: 'progress', summary: '', progress: { current, total } });

    return { torBootstrapProgress, dispatch, emit, emitProgress };
};

describe(createTorBootstrapProgress.name, () => {
    describe('progress', () => {
        it('sets isSlow to false when no previous bootstrap exists', () => {
            const { torBootstrapProgress, emitProgress } = setup();

            emitProgress(10, 100);

            expect(torBootstrapProgress.state.getSnapshot()).toEqual({
                current: 10,
                total: 100,
                isSlow: false,
            });
        });

        it('preserves isSlow from previous bootstrap state', () => {
            const { torBootstrapProgress, emit, emitProgress } = setup();
            emitProgress(5, 100);
            emit({ type: 'slow' });

            emitProgress(50, 100);

            expect(torBootstrapProgress.state.getSnapshot()).toEqual({
                current: 50,
                total: 100,
                isSlow: true,
            });
        });

        it('updates current and total from the new event', () => {
            const { torBootstrapProgress, emitProgress } = setup();
            emitProgress(10, 100);

            emitProgress(75, 200);

            expect(torBootstrapProgress.state.getSnapshot()).toEqual({
                current: 75,
                total: 200,
                isSlow: false,
            });
        });
    });

    describe('slow', () => {
        it('does nothing when no previous bootstrap exists', () => {
            const { torBootstrapProgress, dispatch, emit } = setup();

            emit({ type: 'slow' });

            expect(dispatch).not.toHaveBeenCalled();
            expect(torBootstrapProgress.state.getSnapshot()).toBeNull();
        });

        it('dispatches toast on first slow transition', () => {
            const { torBootstrapProgress, dispatch, emit, emitProgress } = setup();
            emitProgress(10, 100);

            emit({ type: 'slow' });

            expect(dispatch).toHaveBeenCalledTimes(1);
            expect(dispatch).toHaveBeenCalledWith(
                expect.objectContaining({
                    payload: expect.objectContaining({ type: 'tor-is-slow' }),
                }),
            );
            expect(torBootstrapProgress.state.getSnapshot()).toEqual({
                current: 10,
                total: 100,
                isSlow: true,
            });
        });

        it('does not dispatch toast when already slow', () => {
            const { torBootstrapProgress, dispatch, emit, emitProgress } = setup();
            emitProgress(10, 100);
            emit({ type: 'slow' });
            dispatch.mockClear();

            emit({ type: 'slow' });

            expect(dispatch).not.toHaveBeenCalled();
            expect(torBootstrapProgress.state.getSnapshot()).toEqual({
                current: 10,
                total: 100,
                isSlow: true,
            });
        });
    });
});
