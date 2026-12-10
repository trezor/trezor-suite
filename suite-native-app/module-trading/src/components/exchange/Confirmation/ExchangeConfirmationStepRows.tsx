import { useSelector } from 'react-redux';

import { BannerInline, Box } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { selectExchangeSelectedSendAccount } from '@suite-native/trading-state';
import { useTransactionDetails } from '@suite-native/transaction-management';

import { ExchangeConfirmationFeeRow } from './ExchangeConfirmationFeeRow';
import { ExchangeConfirmationTransactionIdRow } from './ExchangeConfirmationTransactionIdRow';

export type ExchangeConfirmationStepRowsProps = {
    txid: string | null;
    isFailed: boolean;
};

export const ExchangeConfirmationStepRows = ({
    txid,
    isFailed,
}: ExchangeConfirmationStepRowsProps) => {
    const sendAccount = useSelector(selectExchangeSelectedSendAccount);
    const { transaction, openInBlockchain } = useTransactionDetails({
        accountKey: sendAccount?.key ?? null,
        txid,
    });

    return (
        <>
            <ExchangeConfirmationFeeRow transaction={transaction} />
            <ExchangeConfirmationTransactionIdRow txid={txid} onPress={openInBlockchain} />
            {isFailed && (
                <Box padding="sp16">
                    <BannerInline
                        title={<Translation id="moduleTrading.tradingConfirmationScreen.error" />}
                        intent="critical"
                    />
                </Box>
            )}
        </>
    );
};
