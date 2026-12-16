import type { DeviceAuthenticityConfig } from '@trezor/device-authenticity';
import { deviceAuthenticityConfig } from '@trezor/device-authenticity';
import { DeviceModelInternal } from '@trezor/device-utils';

import TrezorConnect from '../../../src';
import { conditionalTest, getController, initTrezorConnect, setup } from '../../common.setup';

const controller = getController();

describe('TrezorConnect.authenticateDevice', () => {
    let expectedDeviceModel: DeviceModelInternal;

    beforeAll(async () => {
        await setup(controller, {
            mnemonic: 'mnemonic_all',
        });
        await initTrezorConnect(controller);

        // Suite is expected to persist the device model and verify its integrity (see deviceInvariabilityCheck), but for E2E purposes we can simply feed it back from features.
        const features = await TrezorConnect.getFeatures();
        if (!features.success) throw new Error(features.error.message);
        expectedDeviceModel = features.payload.internal_model;
    });

    afterAll(() => {
        controller.dispose();
        TrezorConnect.dispose();
    });

    // NOTE: emulator uses different provisioning keys than production FW (different than ./data/deviceAuthenticityConfig)
    const config: DeviceAuthenticityConfig = {
        ...deviceAuthenticityConfig,
        ...Object.fromEntries(
            Object.entries(deviceAuthenticityConfig)
                // if debug property is available, replace the normal keys with debug keys, so that we can test them as if they were prod keys
                .filter(
                    ([_, value]) => typeof value === 'object' && value !== null && 'debug' in value,
                )
                .map(([key, value]: [string, any]) => [
                    key,
                    {
                        rootPubKeysOptiga: value.debug.rootPubKeysOptiga,
                        rootPubKeysTropic: value.debug.rootPubKeysTropic,
                        rootPubKeysMLDSA: value.debug.rootPubKeysMLDSA,
                    },
                ]),
        ),
    };

    conditionalTest(['*T3W1', '<2.12.3'], 'validation successful - tropic and mcu', async () => {
        const result = await TrezorConnect.authenticateDevice({
            expectedDeviceModel,
            config,
        });

        expect(result).toMatchObject({
            success: true,
            payload: {
                optigaResult: { valid: true },
                tropicResult: { valid: true },
                mcuResult: { valid: true },
            },
        });
    });

    conditionalTest(['*T3T1', '*T3B1', '*T2B1'], 'validation successful - optiga', async () => {
        const result = await TrezorConnect.authenticateDevice({
            expectedDeviceModel,
            config,
        });

        expect(result).toMatchObject({
            success: true,
            payload: {
                optigaResult: { valid: true },
                tropicResult: null,
            },
        });
    });

    conditionalTest(
        ['!T2T1', '!T1B1'],
        'validation unsuccessful (rootPubKey not found)',
        async () => {
            const result = await TrezorConnect.authenticateDevice({
                expectedDeviceModel,
                config: {
                    ...config,
                    ...Object.fromEntries(
                        Object.entries(config)
                            .filter(([key, _]) =>
                                Object.values(DeviceModelInternal).includes(
                                    key as DeviceModelInternal,
                                ),
                            )
                            .map(([key, _]) => [
                                key,
                                {
                                    rootPubKeysOptiga: [],
                                    rootPubKeysTropic: [],
                                },
                            ]),
                    ),
                },
            });

            expect(result).toMatchObject({
                success: true,
                payload: {
                    optigaResult: { valid: false, error: 'ROOT_PUBKEY_NOT_FOUND' },
                },
            });
        },
    );

    conditionalTest(
        ['*T3T1', '*T3B1', '*T2B1'],
        'sanity check unsuccessful (caPubkey is on blacklist)',
        async () => {
            const result = await TrezorConnect.authenticateDevice({
                expectedDeviceModel,
                config,
                blacklistConfig: {
                    version: 1,
                    blacklistedCaPubKeys: [
                        '04829e8965018feb542e9236c9b2ce08f864a55ed9183d0259564f0e05345b04676a0bef36c59d21d3c24868b5601f0b1193a6bfcf6d814e1cfb79c2256a05e953',
                        '0410a6bc4f9eb52fd450be2c365189ea6a523fdddd62e44566dc349a8c7f813144cde81c8c106b74bfceae9c8ca5202af635ce1a5330c41c708ebbf505e025c339',
                        '04e979dab5fc3ed274f7a217850af3d483ed7e221f9a9845e1462ad8dd63e51c084682d736675df6273a114289f26e0150bd1cda97834c537f11e3506761352159',
                        '04f7c60026bfbb9bc75bcdf57bc3357457a16cfe25293f996bc32ee73597c9864f5ed8d2359f58b6797d69ef03b50fc3e99ac02a893b945f67b460fa84a6b2b35c',
                    ],
                },
            });

            expect(result).toMatchObject({
                success: true,
                payload: {
                    optigaResult: { valid: false, error: 'CA_PUBKEY_BLACKLISTED' },
                },
            });
        },
    );
});
