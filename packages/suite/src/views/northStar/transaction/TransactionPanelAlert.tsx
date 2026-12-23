import { Translation } from '@suite/intl';
import { type TransactionDisplay } from '@suite-common/wallet-core';
import { Banner } from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

type TransactionPanelAlertProps = {
    transaction: WalletAccountTransaction;
    display: TransactionDisplay;
};

/** The red message of a failed or a suspicious transaction. */
export const TransactionPanelAlert = ({ transaction, display }: TransactionPanelAlertProps) => {
    if (display.isSuspicious) {
        return (
            <Banner
                intent="critical"
                description={<Translation id="TR_NS_TX_SCAM_WARNING" />}
                data-testid="@north-star/transaction/alert"
            />
        );
    }

    if (display.kind !== 'failed') {
        return null;
    }

    // The reason is given only where the network reports one.
    const reason = transaction.ethereumSpecific?.error;

    return (
        <Banner
            intent="critical"
            description={
                reason ? (
                    <Translation id="TR_NS_TX_FAILED_REASON" values={{ reason }} />
                ) : (
                    <Translation id="TR_NS_TX_FAILED_WARNING" />
                )
            }
            data-testid="@north-star/transaction/alert"
        />
    );
};
