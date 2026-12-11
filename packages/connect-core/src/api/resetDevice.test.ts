import ResetDevice from './resetDevice';
import type { MethodContext } from '../core/AbstractMethod';
import type { Device } from '../device/Device';
import { createUiPromiseManager } from '../utils/uiPromiseManager';

type MockDeviceParams = {
    isEntropyCheckSupported: boolean;
    typedCall: jest.Mock;
};

const mockDevice = ({ isEntropyCheckSupported, typedCall }: MockDeviceParams) =>
    ({
        unavailableCapabilities: isEntropyCheckSupported ? {} : { entropyCheck: 'update-required' },
        getCommands: () => ({ typedCall }),
    }) as unknown as Device;

const createContext = (): MethodContext => ({
    sendCoreMessage: jest.fn(),
    createUiPromise: createUiPromiseManager().create,
});

const runResetDevice = (entropyCheck: boolean | undefined, device: MockDeviceParams) => {
    const method = new ResetDevice({
        payload: { method: 'resetDevice', skip_backup: true, entropy_check: entropyCheck },
    });
    method.setDevice(mockDevice(device));

    return method.run(createContext());
};

const resolvingTypedCall = () => jest.fn().mockResolvedValue({ message: {} });

describe('ResetDevice', () => {
    it('rejects a requested entropy check the firmware does not support', async () => {
        const typedCall = resolvingTypedCall();

        await expect(
            runResetDevice(true, { isEntropyCheckSupported: false, typedCall }),
        ).rejects.toMatchObject({ code: 'Device_MissingCapability' });
        expect(typedCall).not.toHaveBeenCalled();
    });

    it('creates the wallet without entropy check when the firmware does not support it and it was not requested', async () => {
        const typedCall = resolvingTypedCall();

        await expect(
            runResetDevice(undefined, { isEntropyCheckSupported: false, typedCall }),
        ).resolves.toEqual({ message: 'Success' });
        expect(typedCall).toHaveBeenCalledWith(
            'ResetDevice',
            'EntropyRequest',
            expect.objectContaining({ entropy_check: false }),
        );
    });

    it('runs the entropy check by default when the firmware supports it', async () => {
        const typedCall = jest
            .fn()
            .mockResolvedValueOnce({ message: { entropy_commitment: '00' } })
            .mockRejectedValueOnce(new Error('stop after ResetDevice'));

        await expect(
            runResetDevice(undefined, { isEntropyCheckSupported: true, typedCall }),
        ).rejects.toThrow();
        expect(typedCall).toHaveBeenCalledWith(
            'ResetDevice',
            'EntropyRequest',
            expect.objectContaining({ entropy_check: true }),
        );
        expect(typedCall).toHaveBeenCalledWith('EntropyAck', 'EntropyCheckReady', {
            entropy: expect.any(String),
        });
    });

    it('creates the wallet without entropy check when it is disabled', async () => {
        const typedCall = resolvingTypedCall();

        await expect(
            runResetDevice(false, { isEntropyCheckSupported: true, typedCall }),
        ).resolves.toEqual({ message: 'Success' });
        expect(typedCall).toHaveBeenCalledWith(
            'ResetDevice',
            'EntropyRequest',
            expect.objectContaining({ entropy_check: false }),
        );
    });
});
