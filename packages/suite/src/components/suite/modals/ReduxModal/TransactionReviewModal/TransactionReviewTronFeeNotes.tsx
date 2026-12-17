import { FormattedCryptoAmount } from '@suite/amount';
import { getTronFeeLimitSun } from '@suite/fees';
import { useTranslation } from '@suite/intl';
import { calculateTronFeeBreakdown } from '@suite-common/wallet-utils';
import { Note } from '@trezor/components';
import { ReceiptIcon } from '@trezor/icons';

import { useTransactionReviewSubject } from './TransactionReviewContext/useTransactionReviewContext';

export const TransactionReviewTronFeeNotes = () => {
    const { account, tx, fee } = useTransactionReviewSubject();
    const { translationString } = useTranslation();

    const tronResources = account.networkType === 'tron' ? account.misc.tronResources : undefined;
    const feeLimitSun = getTronFeeLimitSun({ tx, formFeeLimit: fee.enteredLimit });
    const { trxBurned, coveredEnergy, coveredBandwidth } =
        calculateTronFeeBreakdown(tx, tronResources, account.symbol, feeLimitSun) ?? {};

    return (
        <>
            {trxBurned && !trxBurned.isZero() && (
                <Note data-testid="@modal/header/tron-burned" icon={ReceiptIcon}>
                    <FormattedCryptoAmount
                        disableHiddenPlaceholder
                        value={trxBurned.toString()}
                        networkSymbol={account.symbol}
                    />
                </Note>
            )}
            {coveredBandwidth?.gt(0) && (
                <Note data-testid="@modal/header/tron-bandwidth" icon={ReceiptIcon}>
                    {translationString('TR_TRON_FEE_BANDWIDTH', {
                        count: coveredBandwidth.toNumber(),
                    })}
                </Note>
            )}
            {coveredEnergy?.gt(0) && (
                <Note data-testid="@modal/header/tron-energy" icon={ReceiptIcon}>
                    {translationString('TR_TRON_FEE_ENERGY', {
                        count: coveredEnergy.toNumber(),
                    })}
                </Note>
            )}
        </>
    );
};
