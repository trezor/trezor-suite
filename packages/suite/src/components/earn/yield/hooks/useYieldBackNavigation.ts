import { useCallback, useEffect, useRef } from 'react';

import { type Route, goBackThunk, selectRouteName } from '@suite/router';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { getResolvedYieldFlowData, selectYieldSessionByFlowKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { type YieldNavigationPayload, useReportYieldNavigation } from './useReportYieldNavigation';

const getExitDestination = (
    routeName: Route['name'] | undefined,
): YieldNavigationPayload['to'] | null => {
    switch (routeName) {
        case 'suite-earn':
            return 'earn-dashboard';
        case 'earn-yield-vault':
            return 'vault-detail';
        default:
            return null;
    }
};

type UseYieldBackNavigationParams = {
    flowType?: 'deposit' | 'withdraw' | 'claim';
    account?: Account;
    vault?: YieldDtoV2;
};

export const useYieldBackNavigation = ({
    flowType,
    account,
    vault,
}: UseYieldBackNavigationParams) => {
    const { dispatch, getState } = useServices(injectDispatch, injectGetState);
    const reportYieldNavigation = useReportYieldNavigation();
    const networkSymbol = account?.symbol;
    const vaultId = vault?.id;
    const resolvedFlowKey = getResolvedYieldFlowData({ account, vault }).flowKey;
    const flowKey = flowType === 'claim' ? account?.key : resolvedFlowKey;
    const isComplete = useSelector(
        state =>
            !!flowType &&
            !!flowKey &&
            selectYieldSessionByFlowKey(state, flowType, flowKey)?.step === 'complete',
    );
    const exitPayloadRef = useRef<Omit<YieldNavigationPayload, 'to'> | null>(null);

    // Keep the last resolved flow before navigation can dispose its session or header context.
    useEffect(() => {
        if (!flowType || selectRouteName(getState()) !== `earn-yield-${flowType}`) return;

        exitPayloadRef.current = flowKey
            ? {
                  action: isComplete ? 'continue' : 'cancel',
                  from: `${flowType}-form`,
                  networkSymbol,
                  ...(vaultId && { vaultId }),
              }
            : null;
    }, [flowKey, flowType, getState, isComplete, networkSymbol, vaultId]);

    useEffect(
        () => () => {
            const to = getExitDestination(selectRouteName(getState()));
            const exitPayload = exitPayloadRef.current;

            if (!to || !exitPayload) return;

            reportYieldNavigation({
                action: exitPayload.action,
                from: exitPayload.from,
                to,
                networkSymbol: exitPayload.networkSymbol,
                ...(exitPayload.vaultId && { vaultId: exitPayload.vaultId }),
            });
        },
        [reportYieldNavigation, getState],
    );

    return useCallback(
        () => dispatch(goBackThunk({ fallback: { routeName: 'suite-earn' } })),
        [dispatch],
    );
};
