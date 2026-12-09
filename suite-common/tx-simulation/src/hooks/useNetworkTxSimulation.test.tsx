/**
 * @jest-environment jsdom
 */
import { newTestQueryClient, renderHookWithQueryClient, waitFor } from '@suite-common/test-utils';

import { scanNetworkTx } from '../scanNetworkTx';
import type { NetworkTxSimulationResult } from '../types';
import type { GetTxSimulationParams } from '../utils';
import { useNetworkTxSimulation } from './useNetworkTxSimulation';

jest.mock('../scanNetworkTx', () => ({ scanNetworkTx: jest.fn() }));

const mockScanNetworkTx = jest.mocked(scanNetworkTx);

const input: GetTxSimulationParams = {
    method: 'solanaSignTransaction',
    params: {
        chain: 'mainnet',
        encoding: 'base58',
        transactions: ['2bL'],
        account_address: 'GsbwXfJraMomNxBcjYLcG3mxkBUiyWXAB32fGbSMQRdW',
        metadata: { url: 'https://app.uniswap.org', non_dapp: true },
        options: ['validation', 'simulation'],
    },
};

const result: NetworkTxSimulationResult = {
    method: 'solanaSignTransaction',
    payload: { encoding: 'base64', request_id: null, status: 'SUCCESS', needsDisclaimer: false },
};

describe('useNetworkTxSimulation', () => {
    beforeEach(() => {
        mockScanNetworkTx.mockReset();
        mockScanNetworkTx.mockResolvedValue(result);
    });

    it('scans the transaction and reports the result', async () => {
        const onSuccess = jest.fn();

        const { result: hook } = renderHookWithQueryClient(() =>
            useNetworkTxSimulation(input, { onSuccess }),
        );

        await waitFor(() => expect(hook.current.data).toEqual(result));
        expect(mockScanNetworkTx).toHaveBeenCalledWith(input);
        expect(onSuccess).toHaveBeenCalledTimes(1);
        expect(onSuccess).toHaveBeenCalledWith(result);
    });

    it('reports a result already in the cache to a new form', async () => {
        const queryClient = newTestQueryClient();
        const first = renderHookWithQueryClient(() => useNetworkTxSimulation(input), {
            queryClient,
        });
        await waitFor(() => expect(first.result.current.data).toEqual(result));

        const onSuccess = jest.fn();
        renderHookWithQueryClient(() => useNetworkTxSimulation(input, { onSuccess }), {
            queryClient,
        });

        await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(result));
    });

    it('does not scan without params', () => {
        const onSuccess = jest.fn();

        const { result: hook } = renderHookWithQueryClient(() =>
            useNetworkTxSimulation(null, { onSuccess }),
        );

        expect(hook.current.fetchStatus).toBe('idle');
        expect(mockScanNetworkTx).not.toHaveBeenCalled();
        expect(onSuccess).not.toHaveBeenCalled();
    });
});
