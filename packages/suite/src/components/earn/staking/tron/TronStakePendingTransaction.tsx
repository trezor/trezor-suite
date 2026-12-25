import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { EarnPendingTransaction } from '#src/components/earn/common/EarnPendingTransaction';

import { useTronStakeContext } from './TronStakeContext';

export const TronStakePendingTransaction = () => {
    const { dispatch } = useServices(injectDispatch);
    const { account, actions } = useTronStakeContext();
    const { pendingTxid } = actions;

    if (!pendingTxid) {
        return null;
    }

    return (
        <EarnPendingTransaction
            txid={pendingTxid}
            title={<Translation id="TR_CONFIRMING_TX" />}
            onTxClick={txid =>
                dispatch(
                    openModal({
                        type: 'transaction-detail',
                        txid,
                        descriptor: account.descriptor,
                        symbol: account.symbol,
                        deviceState: account.deviceState,
                        flow: 'detail',
                    }),
                )
            }
        />
    );
};
