import type { DefinitionsChannel } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import type { PartialDevice } from '@trezor/device-utils';
import type { PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import {
    type EthereumEnhancePrecomposedTransactionDeps,
    createEthereumEnhancePrecomposedTransaction,
} from './enhanceEthereumPrecomposedTransaction';

const TOKEN_CONTRACT = '0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const TOKEN_FILE = 'chain-id/1/token-a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48.dat';

const precomposedTransaction = {
    type: 'final',
    token: { contract: TOKEN_CONTRACT },
    outputs: [],
} as unknown as PrecomposedTransactionFinal;

describe('createEthereumEnhancePrecomposedTransaction', () => {
    it.each<[DefinitionsChannel | undefined, [number, number, number], string]>([
        [undefined, [2, 12, 0], `https://data.trezor.io/firmware/definitions/eth/${TOKEN_FILE}`],
        [
            'production',
            [2, 13, 0],
            `https://data.trezor.io/firmware/definitions/v2/eth/${TOKEN_FILE}`,
        ],
        [
            'development',
            [2, 13, 0],
            `https://dev.firmware.sldev.cz/unsigned/v2/definitions/eth/${TOKEN_FILE}`,
        ],
        [
            'development',
            [1, 14, 1],
            `https://dev.firmware.sldev.cz/unsigned/v1/definitions/eth/${TOKEN_FILE}`,
        ],
        [
            'signed',
            [2, 13, 0],
            `https://dev.firmware.sldev.cz/signed/v2/definitions/eth/${TOKEN_FILE}`,
        ],
    ])(
        'checks the token definition on the %s channel for firmware %j',
        async (channel, [major_version, minor_version, patch_version], url) => {
            const fetch = mock<EthereumEnhancePrecomposedTransactionDeps['fetch']>(() =>
                Promise.resolve({ ok: true } as Response),
            );
            const enhance = createEthereumEnhancePrecomposedTransaction(
                createMockDeps<EthereumEnhancePrecomposedTransactionDeps>({
                    getDefinitionsChannel: () => channel,
                    fetch,
                }),
            );
            const device = {
                features: { major_version, minor_version, patch_version },
            } as PartialDevice;

            const result = await enhance('eth', {
                formState: {},
                precomposedTransaction,
                device,
            });

            expect(fetch).toHaveBeenCalledWith(url, { method: 'HEAD' });
            expect(result).toEqual({ precomposedTransaction, isTokenKnown: true });
        },
    );
});
