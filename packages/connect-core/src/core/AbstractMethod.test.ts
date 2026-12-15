import type { CoinInfo } from '@trezor/connect-common';
import { DeviceModelInternal } from '@trezor/device-utils';
import type { Capability } from '@trezor/protobuf/src/definitions';

import { AbstractMethod, type MethodContext, type MethodReturnType } from './AbstractMethod';
import { getMiscNetwork } from '../data/coinInfo';
import * as enabledNetworksStore from '../data/enabledNetworksStore';
import type { Device } from '../device/Device';

// Minimal concrete subclass used to exercise resolveCardanoCapability()'s derivation behavior.
class TestMethod extends AbstractMethod<any> {
    constructor(
        message: any,
        params: any,
        capabilities: Capability[] = [],
        coins: (CoinInfo | undefined)[] = [],
    ) {
        super(message, params);
        this.requiredDeviceCapabilities = capabilities;
        this.requiredFirmwareCoins = coins;
    }

    run(_context: MethodContext): Promise<MethodReturnType<any>> {
        return Promise.resolve(undefined as any);
    }
}

const withDevice = (
    required: Capability[],
    deviceCapabilities: Capability[],
    model = DeviceModelInternal.T1B1,
    firmwareType?: 'bitcoin-only',
    coins: (CoinInfo | undefined)[] = [getMiscNetwork('trx')],
) => {
    const method = new TestMethod(
        { payload: { method: 'tronGetAddress' } } as any,
        undefined,
        required,
        coins,
    );
    method.setDevice({
        features: { capabilities: deviceCapabilities, internal_model: model },
        firmwareType,
    } as unknown as Device);

    return method;
};

const make = (method: string, params: Record<string, unknown> = {}) =>
    new TestMethod({ payload: { method, ...params } } as any, undefined);

const resolved = (method: string, params: Record<string, unknown> = {}) => {
    const m = make(method, params);
    m.resolveCardanoCapability();

    return m;
};

describe('AbstractMethod Cardano enablement', () => {
    // Reset the singleton between tests.
    afterEach(() => {
        enabledNetworksStore.set([]);
    });

    describe("resolveCardanoCapability allows calls once 'ada' is enabled", () => {
        beforeEach(() => {
            enabledNetworksStore.set([{ coin: 'ada' }]);
        });

        it('cardano* method enables derivation', () => {
            expect(resolved('cardanoGetAddress').useCardanoDerivation).toBe(true);
        });

        it('payload coin ada enables derivation', () => {
            expect(resolved('getAccountInfo', { coin: 'ada' }).useCardanoDerivation).toBe(true);
        });

        it('derivation is on for any method once ada is declared (driven by the store)', () => {
            expect(resolved('getPublicKey').useCardanoDerivation).toBe(true);
        });
    });

    describe("'tada' (Cardano testnet) is symmetric with 'ada'", () => {
        it("enabling only 'tada' allows a tada-bound call", () => {
            enabledNetworksStore.set([{ coin: 'tada' }]);
            expect(resolved('getAccountInfo', { coin: 'tada' }).useCardanoDerivation).toBe(true);
        });

        it("enabling only 'tada' allows an ada-bound call (both drive derive_cardano)", () => {
            enabledNetworksStore.set([{ coin: 'tada' }]);
            expect(resolved('cardanoGetAddress').useCardanoDerivation).toBe(true);
        });

        it("enabling only 'ada' allows a tada-bound call", () => {
            enabledNetworksStore.set([{ coin: 'ada' }]);
            expect(resolved('getAccountInfo', { coin: 'tada' }).useCardanoDerivation).toBe(true);
        });
    });

    describe('leaves non-Cardano calls untouched', () => {
        it('keeps derivation off when ada is not enabled', () => {
            expect(resolved('getAccountInfo', { coin: 'btc' }).useCardanoDerivation).toBe(false);
        });

        it('ignores non-Cardano coins in a bundle', () => {
            const method = resolved('discoverAccounts', {
                coins: [{ symbol: 'btc' }, { symbol: 'eth' }],
            });
            expect(method.useCardanoDerivation).toBe(false);
        });
    });
});

describe('AbstractMethod checkDeviceCapability', () => {
    it('names the coin when Trezor Model One lacks its capability', () => {
        const method = withDevice(['Capability_Tron'], ['Capability_Bitcoin']);

        expect(() => method.checkDeviceCapability()).toThrow(
            'Tron is not supported on Trezor Model One.',
        );
    });

    it('keeps the generic message on a device that may gain the capability', () => {
        const method = withDevice(['Capability_Tron'], [], DeviceModelInternal.T2T1);

        expect(() => method.checkDeviceCapability()).toThrow(
            'Device does not have capability to call this method.',
        );
    });

    it('points to the Universal firmware when Bitcoin-only firmware is installed', () => {
        const method = withDevice(
            ['Capability_Tron'],
            [],
            DeviceModelInternal.T1B1,
            'bitcoin-only',
        );

        expect(() => method.checkDeviceCapability()).toThrow('Bitcoin-only firmware');
    });

    it('passes when the device has every required capability', () => {
        const method = withDevice(['Capability_Tron'], ['Capability_Tron']);

        expect(() => method.checkDeviceCapability()).not.toThrow();
    });
});
