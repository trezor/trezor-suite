import { events } from '@suite-common/analytics';
import { type FormState } from '@suite-common/wallet-types';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

type ReportTransactionCreatedParams = {
    analytics: NativeAnalyticsDep['analytics'];
    symbol: NetworkSymbol;
    precomposedTransaction: PrecomposedTransactionFinal;
    formState: Pick<FormState, 'options' | 'selectedFee'>;
    txType: 'stake' | 'yield';
};

export const reportTransactionCreated = ({
    analytics,
    symbol,
    precomposedTransaction,
    formState,
    txType,
}: ReportTransactionCreatedParams) =>
    analytics.report({
        type: events.transactionCreatedEvent.name,
        payload: {
            action: 'sent',
            symbol,
            tokens: precomposedTransaction.token?.symbol ?? '',
            outputsCount: precomposedTransaction.outputs.length,
            broadcast: true,
            bitcoinLocktime: formState.options.includes('bitcoinLocktime'),
            transactionData: formState.options.includes('transactionData'),
            ethereumNonce: formState.options.includes('ethereumNonce'),
            destinationTag: formState.options.includes('destinationTag'),
            selectedFee: formState.selectedFee ?? 'normal',
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            txType,
        },
    });
