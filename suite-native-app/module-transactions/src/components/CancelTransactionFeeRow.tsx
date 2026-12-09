import { Box } from '@suite-native/atoms';
import { CryptoToFiatAmountFormatter, ExactCryptoAmountFormatter } from '@suite-native/formatters';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { TransactionDetailRow } from './TransactionDetailRow';

type CancelTransactionFeeRowProps = {
    title: string;
    fee: string;
    symbol: WalletAccountTransaction['symbol'];
};

export const CancelTransactionFeeRow = ({ title, fee, symbol }: CancelTransactionFeeRowProps) => (
    <TransactionDetailRow title={title}>
        <Box alignItems="flex-end">
            <ExactCryptoAmountFormatter
                value={fee}
                symbol={symbol}
                variant="body-sm"
                color="contentPrimary"
                isBalance={false}
            />
            <CryptoToFiatAmountFormatter
                value={fee}
                symbol={symbol}
                variant="body-sm"
                color="contentSecondary"
            />
        </Box>
    </TransactionDetailRow>
);
