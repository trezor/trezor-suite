import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import {
    type WardStorageRequest,
    type WardStorageResult,
    injectDesktopApi,
} from '@suite/desktop-app-api';
import { selectSuiteLifecycleStatus } from '@suite/suite-lifecycle';
import { type WardStorage, injectWardStorage } from '@suite/ward-storage';
import { useServices } from '@trezor/dependency-injection';
import { exhaustive } from '@trezor/type-utils';

// The service checks every field again, so the request goes to it as main relayed it.
const answerWardStorageRequest = async (
    wardStorage: WardStorage,
    request: WardStorageRequest,
): Promise<WardStorageResult> => {
    switch (request.op) {
        case 'open': {
            const opened = await wardStorage.open(request);

            return opened.success
                ? { ok: true, persistence: opened.payload.persistence }
                : { ok: false, error: opened.error };
        }
        case 'rows': {
            const rows = await wardStorage.rows(request);

            return rows.success
                ? { ok: true, history: rows.payload }
                : { ok: false, error: rows.error };
        }
        case 'upsert': {
            const upserted = await wardStorage.upsert(request);

            return upserted.success ? { ok: true } : { ok: false, error: upserted.error };
        }
        case 'close':
            await wardStorage.close(request);

            return { ok: true };
        default:
            return exhaustive(request);
    }
};

/**
 * Serves the stores of the wardd Suite desktop runs, which keeps each wallet's rows here. A
 * request and its answer are never dispatched, logged or reported: they carry the rows.
 */
export const useWardStorageDesktop = () => {
    const { desktopApi, wardStorage } = useServices(injectDesktopApi, injectWardStorage);
    const isSuiteReady = useSelector(selectSuiteLifecycleStatus) === 'ready';
    const isServing = useRef(false);

    // Once per page. A lifecycle change keeps it serving: wardd's open stores live on.
    useEffect(() => {
        if (!isSuiteReady || isServing.current || !desktopApi.available) return;

        isServing.current = true;
        desktopApi.on('ward-storage/request', async request => {
            const result = await answerWardStorageRequest(wardStorage, request);

            // Main has gone or stopped waiting, so there is no one to tell.
            desktopApi.wardStorageResponse({ ...result, id: request.id }).catch(() => {});
        });
        // A main process that cannot take it keeps wardd off, and WARD calls fail open.
        desktopApi.wardStorageReady().catch(() => {});
    }, [desktopApi, wardStorage, isSuiteReady]);

    useEffect(
        () => () => {
            if (isServing.current) {
                isServing.current = false;
                desktopApi.removeAllListeners('ward-storage/request');
            }
        },
        [desktopApi],
    );
};
