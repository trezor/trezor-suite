import { selectFullSelectedAccount } from '@suite/account';
import { gotoThunk } from '@suite/router';
import {
    selectPrecomposedSendForm,
    selectSendPrecomposedTx,
    sendFormActions,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    removeSendFormDraftThunk,
    signAndPushSendFormTransactionThunk,
} from '#src/actions/wallet/send/sendFormThunks';
import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewSendBody } from './TransactionReviewSendBody';
import { type TransactionReviewSourceProps } from './TransactionReviewSourceProps';
import { TransactionReviewModalExchange } from '../TransactionReviewModalExchange';
import { TransactionReviewModalSell } from '../TransactionReviewModalSell';

const TransactionReviewSendForm = ({ decision, children }: TransactionReviewSourceProps) => {
    const precomposedForm = useSelector(selectPrecomposedSendForm);
    const precomposedTx = useSelector(selectSendPrecomposedTx);
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const { dispatch } = useServices(injectDispatch);

    const handleTryAgainSignTx = async () => {
        if (!precomposedForm || !precomposedTx) return;

        dispatch(sendFormActions.clearSignedTransactionData());

        const result = await dispatch(
            signAndPushSendFormTransactionThunk({
                formState: precomposedForm,
                precomposedTransaction: precomposedTx,
                selectedAccount: selectedAccount.account,
            }),
        )
            .unwrap()
            // Error state is handled by signAndPushSendFormTransactionThunk.
            .catch(() => undefined);

        if (result?.success) {
            dispatch(removeSendFormDraftThunk());
            dispatch(gotoThunk({ routeName: 'wallet-index', preserveParams: true }));
        }
    };

    return (
        <TransactionReviewSendBody decision={decision} tryAgainSignTx={handleTryAgainSignTx}>
            {children}
        </TransactionReviewSendBody>
    );
};

/** A transaction of the send form, which a trade may have composed there. */
export const TransactionReviewSend = (props: TransactionReviewSourceProps) => {
    const tradingSection = useSelector(selectPrecomposedSendForm)?.trading?.activeSection;

    if (tradingSection === 'exchange') return <TransactionReviewModalExchange {...props} />;
    if (tradingSection === 'sell') return <TransactionReviewModalSell {...props} />;

    return <TransactionReviewSendForm {...props} />;
};
