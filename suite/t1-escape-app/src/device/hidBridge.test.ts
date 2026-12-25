/**
 * @jest-environment jsdom
 */

import { mock } from '@trezor/dependency-injection';

import {
    HID_BRIDGE_DEEPLINK,
    type InitHidBridgeParams,
    initHidBridge,
    openHidBridgeDeeplink,
} from './hidBridge';

type InitResult = { success: boolean };

const setup = (init: InitHidBridgeParams<InitResult>['init']) => ({
    init: mock<InitHidBridgeParams<InitResult>['init']>(init),
    openDeeplink: mock<InitHidBridgeParams<InitResult>['openDeeplink']>(() => undefined),
});

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    jest.useRealTimers();
});

describe('initHidBridge', () => {
    it('uses a bridge that runs already without opening Trezor Suite', async () => {
        const params = setup(() => Promise.resolve({ success: true }));

        await expect(initHidBridge(params)).resolves.toEqual({ success: true });
        expect(params.init).toHaveBeenCalledTimes(1);
        expect(params.openDeeplink).not.toHaveBeenCalled();
    });

    it('opens Trezor Suite once and waits until the bridge answers', async () => {
        const startedAt = Date.now();
        const params = setup(() => Promise.resolve({ success: Date.now() - startedAt >= 5_000 }));

        const initialized = initHidBridge(params);
        await jest.advanceTimersByTimeAsync(5_000);

        await expect(initialized).resolves.toEqual({ success: true });
        expect(params.openDeeplink).toHaveBeenCalledTimes(1);
    });

    it('gives up when the bridge never answers', async () => {
        const params = setup(() => Promise.resolve({ success: false }));

        const initialized = initHidBridge(params);
        await jest.advanceTimersByTimeAsync(30_000);

        await expect(initialized).resolves.toEqual({ success: false });
        expect(params.openDeeplink).toHaveBeenCalledTimes(1);

        const attempts = params.init.mock.calls.length;
        await jest.advanceTimersByTimeAsync(30_000);
        expect(params.init).toHaveBeenCalledTimes(attempts);
    });
});

describe('openHidBridgeDeeplink', () => {
    it('opens the link in a hidden frame and removes the frame again', () => {
        openHidBridgeDeeplink();

        const frame = document.querySelector('iframe');
        expect(frame?.src).toBe(HID_BRIDGE_DEEPLINK);
        expect(frame?.style.display).toBe('none');

        jest.runAllTimers();
        expect(document.querySelector('iframe')).toBeNull();
    });
});
