import { FeeRate } from '@suite/fees';
import { Translation } from '@suite/intl';
import { Note, Text } from '@trezor/components';
import { CheckCircleIcon, GasPumpIcon } from '@trezor/icons';

import { useTransactionReviewSubject } from './TransactionReviewContext/useTransactionReviewContext';

/** What an EVM transaction signs besides its amount: the nonce, the gas limit and the gas price. */
export const TransactionReviewEthereumNotes = () => {
    const { account, fee } = useTransactionReviewSubject();

    return (
        <>
            {fee.ethereumNonce !== undefined && (
                <Note data-testid="@modal/header/nonce" icon={CheckCircleIcon}>
                    <Translation id="TR_NONCE" />
                    {': '}
                    <Text data-testid="@modal/header/nonce/value">{fee.ethereumNonce}</Text>
                </Note>
            )}
            <Note data-testid="@modal/header/gas-limit" icon={GasPumpIcon}>
                <Translation id="TR_GAS_LIMIT" />
                {': '}
                <Text data-testid="@modal/header/gas-limit/value">{fee.limit}</Text>
            </Note>
            <Note data-testid="@modal/header/fee-per-gas" icon={GasPumpIcon}>
                <Translation id={fee.isEip1559 ? 'TR_MAX_FEE_PER_GAS' : 'TR_GAS_PRICE'} />
                {': '}
                <FeeRate feeRate={fee.rate} networkType={account.networkType} />
            </Note>
            {fee.maxPriorityFeePerGas !== undefined && (
                <Note data-testid="@modal/header/priority-fee" icon={GasPumpIcon}>
                    <Translation id="TR_MAX_PRIORITY_FEE_PER_GAS" />
                    {': '}
                    <FeeRate feeRate={fee.maxPriorityFeePerGas} networkType={account.networkType} />
                </Note>
            )}
        </>
    );
};
