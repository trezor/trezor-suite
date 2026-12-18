import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    getDefaultBackendType,
    isDirectRpcBackendType,
    isTrezorConnectBackendType,
} from './backendUtils';

describe('backend utils', () => {
    test('getDefaultBackendType', () => {
        expect(getDefaultBackendType(asNetworkSymbol('btc'))).toBe('blockbook');
        expect(getDefaultBackendType(asNetworkSymbol('ltc'))).toBe('blockbook');
        expect(getDefaultBackendType(asNetworkSymbol('ada'))).toBe('blockfrost');
        expect(getDefaultBackendType(asNetworkSymbol('arc'))).toBe('evm-rpc');
        expect(getDefaultBackendType(asNetworkSymbol('tarc'))).toBe('evm-rpc');
    });

    test('isDirectRpcBackendType', () => {
        expect(isDirectRpcBackendType('evm-rpc')).toBe(true);
        expect(isDirectRpcBackendType('blockbook')).toBe(false);
        expect(isDirectRpcBackendType()).toBe(false);
    });

    test('isTrezorConnectBackendType', () => {
        expect(isTrezorConnectBackendType()).toBe(true);
        expect(isTrezorConnectBackendType('blockbook')).toBe(true);
        expect(isTrezorConnectBackendType('coinjoin')).toBe(false);
        // @ts-expect-error
        expect(isTrezorConnectBackendType('gibberish')).toBe(false);
        // @ts-expect-error
        expect(isTrezorConnectBackendType({})).toBe(false);
    });
});
