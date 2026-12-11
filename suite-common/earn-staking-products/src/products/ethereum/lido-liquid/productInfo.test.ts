import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

import { LIDO_API_TIMEOUT_MS, fetchEthereumLidoLiquidProductInfo } from './productInfo';

it('keeps the wstETH valuation if optional API response bodies time out', async () => {
    jest.useFakeTimers();

    try {
        const networkSymbol = asNetworkSymbol('eth');
        const deployment = getLidoDeployment(networkSymbol)!;
        const value = 1250000000000000000n;
        const response = Response.json(null);
        jest.spyOn(response, 'json').mockImplementation(() => new Promise(() => {}));
        const received = jest.fn();

        const result = fetchEthereumLidoLiquidProductInfo(
            {
                getTrezorBlockchain: () => ({
                    evmRpcCall: () =>
                        Promise.resolve(ok({ data: `0x${value.toString(16).padStart(64, '0')}` })),
                }),
                fetch: () => Promise.resolve(response),
            },
            { networkSymbol, deployment },
        );
        void result.then(received);

        await jest.advanceTimersByTimeAsync(LIDO_API_TIMEOUT_MS);

        expect(received).toHaveBeenCalledWith(
            expect.objectContaining({
                liquidTokenValue: value.toString(),
                rate: null,
                exitPeriodDays: null,
            }),
        );
    } finally {
        jest.useRealTimers();
    }
});
