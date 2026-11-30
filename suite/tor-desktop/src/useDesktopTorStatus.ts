import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { type TorStatusEvent, injectDesktopApi } from '@suite/desktop-app-api';
import { TorStatus, selectIsTorEnabling, torActions } from '@suite/tor';
import { injectTorBootstrapProgress } from '@suite/tor-types';
import { addToastOnceThunk } from '@suite-common/toast-notifications';
import { useObservable, useServices } from '@trezor/dependency-injection';
import { isDesktop } from '@trezor/env-utils';
import { injectDispatch } from '@trezor/redux-utils';

type UseDesktopTorStatusParams = {
    onStatusChange: (params: { status: TorStatus }) => void;
};

// On desktop the Tor daemon is controlled locally; status arrives as events from the desktop
// process via `desktopApi`, bootstrap progress through the `torBootstrapProgress` service.
export const useDesktopTorStatus = ({ onStatusChange }: UseDesktopTorStatusParams) => {
    const { desktopApi, dispatch, torBootstrapProgress } = useServices(
        injectDispatch,
        injectDesktopApi,
        injectTorBootstrapProgress,
    );
    const torBootstrap = useObservable(torBootstrapProgress.state, snapshot => snapshot);
    const isTorEnabling = useSelector(selectIsTorEnabling);

    useEffect(() => {
        if (!isDesktop()) {
            return;
        }

        desktopApi.on('tor/status', (newStatus: TorStatusEvent) => {
            const { type } = newStatus;
            dispatch(torActions.setTorStatus(type));
            onStatusChange({ status: type });

            if (type === TorStatus.Slow) {
                dispatch(addToastOnceThunk({ type: 'tor-is-slow' }));
            }
        });

        if (!isTorEnabling) {
            desktopApi.getTorStatus();
        }

        return () => desktopApi.removeAllListeners('tor/status');
    }, [desktopApi, dispatch, onStatusChange, torBootstrap, isTorEnabling]);

    useEffect(() => {
        if (!isDesktop()) {
            return;
        }

        let previous = torBootstrapProgress.state.getSnapshot();

        return torBootstrapProgress.state.subscribe(() => {
            const next = torBootstrapProgress.state.getSnapshot();
            const isProgressChanged =
                next !== null &&
                (previous === null ||
                    next.current !== previous.current ||
                    next.total !== previous.total);
            previous = next;

            // A reset or a slow flag alone does not change the Tor status.
            if (!isProgressChanged) {
                return;
            }

            if (next.current === next.total) {
                dispatch(torActions.setTorStatus(TorStatus.Enabled));
                onStatusChange({ status: TorStatus.Enabled });
            } else {
                if (!isTorEnabling) {
                    dispatch(torActions.setTorStatus(TorStatus.Enabling));
                }

                onStatusChange({ status: TorStatus.Enabling });
            }
        });
    }, [torBootstrapProgress, dispatch, onStatusChange, isTorEnabling]);
};
