import { useEffect, useEffectEvent } from 'react';

import { useQuery } from '@suite-common/react-query';

import { txSimulationQueryKeys } from '../queryKeys';
import { type NetworkTxSimulationResult } from '../types';
import { type GetTxSimulationParams } from '../utils';

export function isTxSimulationResultWithMethods<
    const Methods extends ReadonlyArray<NetworkTxSimulationResult['method']>,
>(
    methods: Methods,
    result?: NetworkTxSimulationResult | null,
): result is Extract<NetworkTxSimulationResult, { method: Methods[number] }> {
    return result ? methods.includes(result.method) : false;
}

export interface UseTxSimulationProps {
    onSuccess?: (result: NetworkTxSimulationResult) => void;
}

export function useNetworkTxSimulation(
    input: GetTxSimulationParams,
    { onSuccess }: UseTxSimulationProps = {},
) {
    const query = useQuery(txSimulationQueryKeys.networkScan(input));
    const { data } = query;
    const onData = useEffectEvent((result: NetworkTxSimulationResult) => onSuccess?.(result));

    // Also called for a result already in the cache, so a reopened form still gets the estimate.
    useEffect(() => {
        if (data) onData(data);
    }, [data]);

    return query;
}
