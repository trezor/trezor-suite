import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import TrezorConnect from '@trezor/connect';

import { WALLET_MISMATCH_ERROR_CODE, verifyDeviceReady } from './verifyDeviceReady';

const WALLET = 'wallet@device:0';

const device = mockSuiteDevice({
    connected: true,
    available: true,
    state: { staticSessionId: WALLET, sessionId: 'session' },
});

const confirmSession = () =>
    jest
        .spyOn(TrezorConnect, 'getDeviceState')
        .mockResolvedValue({ success: true, payload: { state: {} } });

describe('verifyDeviceReady', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('is ready once the device confirms the session of the expected wallet', async () => {
        const getDeviceState = confirmSession();

        await expect(
            verifyDeviceReady({ device, expectedWallet: WALLET, getSelectedDevice: () => device }),
        ).resolves.toEqual({ status: 'ready' });
        expect(getDeviceState).toHaveBeenCalledTimes(1);
    });

    it('fails without asking the device when another wallet owns the account', async () => {
        const getDeviceState = confirmSession();

        await expect(
            verifyDeviceReady({
                device,
                expectedWallet: 'other-wallet@device:0',
                getSelectedDevice: () => device,
            }),
        ).resolves.toEqual({
            status: 'failed',
            error: expect.objectContaining({ code: WALLET_MISMATCH_ERROR_CODE }),
        });
        expect(getDeviceState).not.toHaveBeenCalled();
    });

    it('is cancelled, not failed, when the user cancels the PIN entry', async () => {
        jest.spyOn(TrezorConnect, 'getDeviceState').mockResolvedValue({
            success: false,
            error: { code: 'Failure_PinCancelled', message: 'cancelled' },
        });

        await expect(
            verifyDeviceReady({ device, getSelectedDevice: () => device }),
        ).resolves.toEqual({ status: 'cancelled' });
    });

    it('fails with the device error when the session does not match', async () => {
        jest.spyOn(TrezorConnect, 'getDeviceState').mockResolvedValue({
            success: false,
            error: { code: 'Device_InvalidState', message: 'Invalid device state' },
        });

        await expect(
            verifyDeviceReady({ device, getSelectedDevice: () => device }),
        ).resolves.toEqual({
            status: 'failed',
            error: { code: 'Device_InvalidState', message: 'Invalid device state' },
        });
    });

    it('fails when another wallet is selected once the prompts are answered', async () => {
        confirmSession();

        const otherWallet = mockSuiteDevice({
            connected: true,
            available: true,
            state: { staticSessionId: 'other-wallet@device:0' },
        });

        await expect(
            verifyDeviceReady({
                device,
                expectedWallet: WALLET,
                getSelectedDevice: () => otherWallet,
            }),
        ).resolves.toEqual({
            status: 'failed',
            error: expect.objectContaining({ code: WALLET_MISMATCH_ERROR_CODE }),
        });
    });

    it('fails when the device is gone once the prompts are answered', async () => {
        confirmSession();

        await expect(
            verifyDeviceReady({
                device,
                expectedWallet: WALLET,
                getSelectedDevice: () => ({ ...device, connected: false }),
            }),
        ).resolves.toEqual({
            status: 'failed',
            error: expect.objectContaining({ code: 'Device_Disconnected' }),
        });
    });
});
