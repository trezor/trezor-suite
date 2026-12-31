import { deviceActions } from '@suite-common/device';
import { type PersistentDeviceData } from '@suite-common/suite-types';
import { defaultDevicePersistentData, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { accountsActions } from '@suite-common/wallet-core';
import { type Account, type DiscoveryStatus } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type StaticSessionId } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type DeepPartial } from '@trezor/type-utils';

import {
    REDACTED_REPLACEMENT,
    redactAccount,
    redactAction,
    redactDevice,
    redactDeviceId,
    redactDiscovery,
    redactPersistentDeviceData,
} from './utils';

describe('logsUtils', () => {
    const account = mockWalletAccount({
        deviceState: '1stTestnetAddress@device_id:0',
        descriptor: asAccountDescriptor(
            'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
        ),
        symbol: asNetworkSymbol('btc'),
    });
    const device = mockSuiteDevice({
        thp: {
            credentials: [
                {
                    trezor_static_public_key: 'trezor-static-public-key',
                    credential: 'credential',
                    host_static_key: 'host-static-key',
                    autoconnect: false,
                },
            ],
            channel: 'f20f',
        },
        passwords: { 1: { fileName: 'file', aesKey: 'aes-key', key: 'key' } },
    });

    describe('redactAccount', () => {
        it('should redact sensitive fields on account', () => {
            expect(redactAccount(account)).toEqual({
                ...account,
                descriptor: REDACTED_REPLACEMENT,
                addresses: REDACTED_REPLACEMENT,
                balance: REDACTED_REPLACEMENT,
                availableBalance: REDACTED_REPLACEMENT,
                formattedBalance: REDACTED_REPLACEMENT,
                history: REDACTED_REPLACEMENT,
                deviceState: REDACTED_REPLACEMENT,
                utxo: REDACTED_REPLACEMENT,
                metadata: REDACTED_REPLACEMENT,
                key: REDACTED_REPLACEMENT,
                page: undefined,
            });
        });

        it('should log only the listed fields of tokens', () => {
            const token = { standard: 'BLOCKFROST', name: 'Coin', symbol: 'COIN' } as const;
            const tokens = [
                { ...token, contract: 'coin-unit', decimals: 6, fingerprint: 'fingerprint' },
                { ...token, contract: 'nft-unit', decimals: 0 },
            ];

            expect(redactAccount({ networkType: 'cardano', tokens })?.tokens).toEqual([
                { ...token, contract: 'coin-unit', decimals: 6, balance: REDACTED_REPLACEMENT },
                {
                    standard: 'BLOCKFROST',
                    contract: REDACTED_REPLACEMENT,
                    name: REDACTED_REPLACEMENT,
                    symbol: REDACTED_REPLACEMENT,
                    decimals: 0,
                    balance: REDACTED_REPLACEMENT,
                },
            ]);
        });

        it.each<[DeepPartial<Account>, object | undefined]>([
            [{ networkType: 'ripple', misc: { sequence: 1, reserve: '2' } }, { reserve: '2' }],
            [{ networkType: 'solana', misc: { rent: 1, owner: 'owner' } }, { rent: 1 }],
            [
                {
                    networkType: 'tron',
                    misc: { tronResources: { totalEnergy: 1, totalEnergyLimit: 2 } },
                },
                { tronResources: { totalEnergyLimit: 2 } },
            ],
            [
                { networkType: 'cardano', misc: { staking: { drep: { drep_id: 'drep' } } } },
                { staking: expect.objectContaining({ drep: REDACTED_REPLACEMENT }) },
            ],
            [{ networkType: 'ethereum', misc: { nonce: '1' } }, undefined],
        ])('should log only the listed network details of %j', (networkAccount, expected) => {
            expect(redactAccount(networkAccount)?.misc).toEqual(expected);
        });
    });

    describe(redactDeviceId.name, () => {
        it('replaces the device id with a short token', () => {
            expect(redactDeviceId('device-id')).toMatch(/^\[redacted-[0-9a-f]{8}\]$/);
        });

        it('returns the same token for the same device id', () => {
            expect(redactDeviceId('device-id')).toBe(redactDeviceId('device-id'));
        });

        it('returns different tokens for different device ids', () => {
            expect(redactDeviceId('device-id')).not.toBe(redactDeviceId('other-device-id'));
        });

        it('falls back to the plain placeholder without a device id', () => {
            expect(redactDeviceId(undefined)).toBe(REDACTED_REPLACEMENT);
            expect(redactDeviceId(null)).toBe(REDACTED_REPLACEMENT);
        });
    });

    describe('redactDevice', () => {
        it('should redact sensitive fields on device', () => {
            expect(redactDevice(device)).toEqual({
                ...device,
                id: redactDeviceId(device.id),
                label: REDACTED_REPLACEMENT,
                firmwareReleaseConfigInfo: REDACTED_REPLACEMENT,
                state: REDACTED_REPLACEMENT,
                metadata: REDACTED_REPLACEMENT,
                passwords: REDACTED_REPLACEMENT,
                key: REDACTED_REPLACEMENT,
                descriptor: { ...device.descriptor, id: REDACTED_REPLACEMENT },
                thp: { ...device.thp, credentials: REDACTED_REPLACEMENT },
                features: {
                    ...device.features,
                    device_id: redactDeviceId(device.features?.device_id),
                    session_id: REDACTED_REPLACEMENT,
                    label: REDACTED_REPLACEMENT,
                },
            });
        });
    });

    describe(redactPersistentDeviceData.name, () => {
        const persistentDeviceData: PersistentDeviceData = {
            ...defaultDevicePersistentData,
            label: 'My Trezor',
            descriptors: [{ apiType: 'usb', id: 'usb-serial' }],
            thp: { credentials: [], channel: 'f20f' },
            authenticityResult: {
                valid: true,
                optigaResult: { valid: true, rootPubKey: 'root', serialNumber: 'optiga-serial' },
                tropicResult: { valid: true, rootPubKey: 'root', serialNumber: 'tropic-serial' },
                mcuResult: {
                    valid: false,
                    error: 'INVALID_DEVICE_SIGNATURE',
                    serialNumber: 'mcu-serial',
                },
            },
            lastEntropyCheckResult: {
                success: true,
                xpubHashes: { "m/84'/0'/0'": 'xpub-hash' },
                discoveryCheckFailedPaths: [],
            },
        };

        it('redacts sensitive data when requested', () => {
            expect(redactPersistentDeviceData(persistentDeviceData, true)).toMatchObject({
                device_id: redactDeviceId(persistentDeviceData.device_id),
                label: REDACTED_REPLACEMENT,
                authenticityResult: {
                    valid: true,
                    optigaResult: {
                        valid: true,
                        rootPubKey: 'root',
                        serialNumber: REDACTED_REPLACEMENT,
                    },
                    tropicResult: {
                        valid: true,
                        rootPubKey: 'root',
                        serialNumber: REDACTED_REPLACEMENT,
                    },
                    mcuResult: {
                        valid: false,
                        error: 'INVALID_DEVICE_SIGNATURE',
                        serialNumber: REDACTED_REPLACEMENT,
                    },
                },
                lastEntropyCheckResult: {
                    success: true,
                    xpubHashes: REDACTED_REPLACEMENT,
                    discoveryCheckFailedPaths: [],
                },
            });
        });

        it('keeps absent identifiers and authenticity results absent', () => {
            const withoutIdentifiers: PersistentDeviceData = {
                ...persistentDeviceData,
                device_id: null,
                label: null,
                authenticityResult: { valid: false, error: 'connect error' },
            };

            expect(redactPersistentDeviceData(withoutIdentifiers, true)).toMatchObject({
                device_id: null,
                label: null,
                authenticityResult: { valid: false, error: 'connect error' },
            });
        });
    });

    describe('redactAction', () => {
        it('redacts the account of an updateSelectedAccount log entry', () => {
            const entry = {
                datetime: 'Thu, 01 Jan 1970 00:00:00 GMT',
                type: accountsActions.updateSelectedAccount.type,
                payload: { account },
            };

            const redactedAccount = (redactAction(entry).payload as { account: Account }).account;

            expect(redactedAccount.descriptor).toBe(REDACTED_REPLACEMENT);
            expect(redactedAccount.deviceState).toBe(REDACTED_REPLACEMENT);
        });

        it.each([deviceActions.connectDevice.type, deviceActions.setRememberDevice.type])(
            'redacts the nested device of a %s log entry',
            type => {
                const entry = {
                    datetime: 'Thu, 01 Jan 1970 00:00:00 GMT',
                    type,
                    payload: { device, remember: true },
                };

                expect(redactAction(entry).payload).toEqual({
                    device: redactDevice(device),
                    remember: true,
                });
            },
        );

        it.each([deviceActions.updateSelectedDevice.type, deviceActions.deviceDisconnect.type])(
            'redacts the device payload of a %s log entry',
            type => {
                const entry = { datetime: 'Thu, 01 Jan 1970 00:00:00 GMT', type, payload: device };

                expect(redactAction(entry).payload).toEqual(redactDevice(device));
            },
        );
    });

    describe(redactDiscovery.name, () => {
        it('redacts duplicate static session id for duplicate passphrase discovery', () => {
            const duplicateDeviceStaticSessionId: StaticSessionId = 'session@device-id:1';
            const discovery: DiscoveryStatus = {
                status: 'passphrase-duplicate',
                duplicateDeviceStaticSessionId,
            };

            expect(redactDiscovery(discovery)).toEqual({
                ...discovery,
                duplicateDeviceStaticSessionId: REDACTED_REPLACEMENT,
            });
        });

        it('keeps other discovery statuses unchanged', () => {
            const discovery: DiscoveryStatus = {
                status: 'progress',
                progress: 1,
                total: 3,
            };

            expect(redactDiscovery(discovery)).toEqual(discovery);
        });

        it('keeps undefined value', () => {
            expect(redactDiscovery(undefined)).toEqual(undefined);
        });
    });
});
