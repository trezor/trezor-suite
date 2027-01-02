import { BridgeTransport, TRANSPORT_ERROR } from '@trezor/transport-common';

import { createBridgeConnection } from './createBridgeConnection';

afterEach(() => {
    jest.restoreAllMocks();
});

describe('createBridgeConnection', () => {
    it.each([
        // The bridge answers, its HID library does not load.
        [TRANSPORT_ERROR.UNEXPECTED_ERROR, 'hid-unavailable'],
        // Nothing answers.
        [TRANSPORT_ERROR.HTTP_ERROR, 'bridge-unreachable'],
        [TRANSPORT_ERROR.ABORTED_BY_TIMEOUT, 'bridge-unreachable'],
    ] as const)('reports a failed enumeration with "%s" as %s', async (code, type) => {
        jest.spyOn(BridgeTransport.prototype, 'enumerate').mockResolvedValue({
            success: false,
            error: { code },
        });

        await expect(createBridgeConnection().findDevice()).resolves.toEqual({
            success: false,
            error: { type },
        });
    });
});
