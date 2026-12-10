import { useEffect, useState } from 'react';

import { reconnectBlockchainThunk } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

/** One connection to a network's backend: the shared one, or the one of an account identity. */
export type BackendConnection = {
    identity?: string;
    resolveTime?: number;
};

/**
 * Reconnects all the given connections of a network at once, whether up or down. The countdown
 * follows the connection that retries first, and the reconnection is in progress until each attempt
 * has finished.
 */
export const useBackendsReconnection = (
    symbol: NetworkSymbol,
    connections: readonly BackendConnection[],
) => {
    const [progress, setProgress] = useState(false);
    const [time, setTime] = useState<number>();

    const { dispatch } = useServices(injectDispatch);

    const resolveTimes = connections
        .map(connection => connection.resolveTime)
        .filter((resolveTime): resolveTime is number => !!resolveTime);
    const resolveTime = resolveTimes.length > 0 ? Math.min(...resolveTimes) : undefined;

    useEffect(() => {
        if (!resolveTime) return;
        const interval = setInterval(() => {
            const secToResolve = Math.round((resolveTime - new Date().getTime()) / 1000);
            setTime(secToResolve);
        }, 500);

        return () => {
            clearInterval(interval);
        };
    }, [resolveTime]);

    const reconnect = async () => {
        setProgress(true);
        const results: any[] = await Promise.all(
            connections.map(({ identity }) =>
                dispatch(reconnectBlockchainThunk({ symbol, identity })),
            ),
        );
        if (results.some(result => !result.success)) {
            setProgress(false);
        }
    };

    const isResolving = typeof time === 'number' && time <= 0;
    const countdownSeconds = !isResolving ? time : undefined;
    const isReconnecting = progress || isResolving;

    return { reconnect, isReconnecting, countdownSeconds };
};

export const useBackendReconnection = (
    symbol: NetworkSymbol,
    identity?: string,
    resolveTime?: number,
) => useBackendsReconnection(symbol, [{ identity, resolveTime }]);
