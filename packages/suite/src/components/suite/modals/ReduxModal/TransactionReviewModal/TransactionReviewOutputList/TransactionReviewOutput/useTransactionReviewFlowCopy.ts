import { getFlowCopy } from './outputTranslations';
import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from '../../TransactionReviewContext/useTransactionReviewContext';

export const useTransactionReviewFlowCopy = () => {
    const { account, device, precomposedForm } = useTransactionReviewContext();
    const { stakeType, evmTxType } = useTransactionReviewFlow();

    return getFlowCopy({
        networkType: account.networkType,
        device,
        stakeType,
        evmTxType,
        tronStaking: precomposedForm.tronStaking,
    });
};
