import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type TransactionReviewContextValue } from '../src/components/suite/modals/ReduxModal/TransactionReviewModal/TransactionReviewContext/TransactionReviewContext';

/** An unsigned ethereum payment on the first step of its review. */
export const mockTransactionReviewContext = (
    overrides: Partial<TransactionReviewContextValue> = {},
): TransactionReviewContextValue => {
    const precomposedTx: TransactionReviewContextValue['precomposedTx'] = {
        type: 'final',
        fee: '1000',
        feePerByte: '1',
        totalSpent: '101000',
        bytes: 0,
        inputs: [],
        outputs: [{ address: 'address', amount: '100000' }],
        outputsPermutation: [0],
    };

    return {
        review: { source: 'send', txInfoState: { precomposedTx, drafts: {} } },
        account: mockWalletAccount({ symbol: asNetworkSymbol('eth'), accountType: 'normal' }),
        device: mockSuiteDevice(),
        precomposedTx,
        precomposedForm: {
            outputs: [],
            feePerUnit: '1',
            feeLimit: '21000',
            options: ['broadcast'],
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            selectedUtxos: [],
        },
        serializedTx: undefined,
        outputs: [],
        reviewStep: 0,
        isFirstStep: true,
        lastButtonRequestCode: null,
        deadline: 0,
        shouldCheckTxTimeValidity: false,
        hasTxReviewExpired: false,
        isSending: false,
        isRbfConfirmedError: false,
        decision: undefined,
        setIsSending: () => undefined,
        onTryAgain: () => undefined,
        onCancel: () => undefined,
        ...overrides,
    };
};
