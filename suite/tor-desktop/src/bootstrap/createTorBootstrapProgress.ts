import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type TorBootstrap, type TorBootstrapProgress } from '@suite/tor-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import { createObservableState } from '@trezor/dependency-injection';
import { type DispatchDep } from '@trezor/redux-utils';

export type TorBootstrapProgressDeps = DesktopApiDep<'on'> & DispatchDep;

export const createTorBootstrapProgress = (
    deps: TorBootstrapProgressDeps,
): TorBootstrapProgress => {
    const { state, update } = createObservableState<TorBootstrap | null>(null);

    deps.desktopApi.on('tor/bootstrap', event => {
        const previous = state.getSnapshot();

        if (event.type === 'slow') {
            // Does not make sense to set bootstrap to slow when there is no bootstrap happening.
            if (!previous) {
                return;
            }

            if (!previous.isSlow) {
                deps.dispatch(
                    notificationsActions.addToast({ type: 'tor-is-slow', autoClose: false }),
                );
            }

            update({ ...previous, isSlow: true });
        }

        if (event.type === 'progress') {
            update({
                current: event.progress.current,
                total: event.progress.total,
                isSlow: previous?.isSlow ?? false,
            });
        }
    });

    return {
        state,
        reset: () => update(null),
    };
};
