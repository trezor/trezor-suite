import { selectAccountIncludingChosenInTrading } from '@suite/account';
import { selectSelectedDevice } from '@suite-common/device';
import { selectStake, selectStakeAccount, stakeActions } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { cancelSignTxThunk, signTransactionThunk } from '#src/actions/wallet/stakeActions';
import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewComposed } from './TransactionReviewComposed';
import { type TransactionReviewSourceProps } from './TransactionReviewSourceProps';
import { ConfirmActionModal } from '../../DeviceContextModal/ConfirmActionModal';

/** A transaction of the staking forms. */
export const TransactionReviewStake = ({ decision, children }: TransactionReviewSourceProps) => {
    const { precomposedTx, precomposedForm, serializedTx, resolvedEthereumNonce } =
        useSelector(selectStake);
    const stakeAccount = useSelector(selectStakeAccount);
    const account = useSelector(selectAccountIncludingChosenInTrading);
    const device = useSelector(selectSelectedDevice);
    const { dispatch } = useServices(injectDispatch);

    const handleTryAgainSignTx = async () => {
        if (!stakeAccount || !precomposedForm || !precomposedTx) return;

        dispatch(stakeActions.dispose());

        await dispatch(
            signTransactionThunk({
                accountKey: stakeAccount.key,
                formValues: precomposedForm,
                transactionInfo: precomposedTx,
            }),
        );
    };

    // Suite has no rows for a Cardano staking transaction, the device alone reviews it.
    if (account?.networkType === 'cardano') {
        return device ? <ConfirmActionModal device={device} /> : null;
    }

    return (
        <TransactionReviewComposed
            source="stake"
            decision={decision}
            precomposedTx={precomposedTx}
            precomposedForm={precomposedForm}
            serializedTx={serializedTx}
            ethereumNonce={resolvedEthereumNonce}
            tryAgainSignTx={handleTryAgainSignTx}
            cancelSignTx={() => dispatch(cancelSignTxThunk())}
        >
            {children}
        </TransactionReviewComposed>
    );
};
