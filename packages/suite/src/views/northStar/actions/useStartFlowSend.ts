import { useStore } from 'react-redux';

import { type NetworksRootState, selectNetworkConfig } from '@suite-common/networks';
import { type Account } from '@suite-common/wallet-types';

import { useStartSendReceiveWithAnalytics } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/hooks/useStartSendReceiveWithAnalytics';

import { useStartMove } from '../move/useStartMove';
import { type FlowRequest } from '../state/northStarSlice';
import { useSendReadinessWarning } from '../status/useSendReadinessWarning';

type StartFlowSendParams = {
    request: FlowRequest;
    account: Account;
};

/**
 * Starts Suite's send flow for a request. One that already names where the money goes, such as
 * an address pasted into the search, has the form prefilled the way a payment link fills it.
 */
export const useStartFlowSend = () => {
    const { startSend } = useStartSendReceiveWithAnalytics();
    const startPrefilledSend = useStartMove();
    // Read when a send starts: which network it is on is only known then.
    const store = useStore<NetworksRootState>();
    const warnIfSendMayFail = useSendReadinessWarning();

    return ({ request, account }: StartFlowSendParams) => {
        warnIfSendMayFail(account.symbol);

        const scheme = selectNetworkConfig(store.getState(), account.symbol)?.protocols[0];

        if (request.address === undefined || scheme === undefined) {
            startSend({ account, contractAddress: request.contractAddress });

            return;
        }

        startPrefilledSend({
            source: account,
            scheme,
            address: request.address,
            contractAddress: request.contractAddress,
            amount: request.amount,
        });
    };
};
