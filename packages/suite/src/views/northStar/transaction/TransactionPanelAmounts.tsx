import { Translation } from '@suite/intl';
import { type TransactionDisplay } from '@suite-common/wallet-core';
import { Column } from '@trezor/components';

import { TransactionAmountBox } from './TransactionAmountBox';

type TransactionPanelAmountsProps = {
    display: TransactionDisplay;
};

/**
 * What the transaction moved. A swap shows what was paid and what was got as two boxes; an
 * approval shows what was allowed and says that no funds moved.
 */
export const TransactionPanelAmounts = ({ display }: TransactionPanelAmountsProps) => {
    const { amountLines, kind } = display;

    if (display.isSuspicious || amountLines.length === 0) {
        return null;
    }

    const isFailed = kind === 'failed';
    const paid = amountLines.filter(line => line.sign === 'negative');
    const got = amountLines.filter(line => line.sign === 'positive');
    const isExchange = paid.length > 0 && got.length > 0;

    if (isExchange) {
        return (
            <Column gap={8} alignItems="stretch">
                {paid.map((line, position) => (
                    <TransactionAmountBox
                        key={`paid-${position}`}
                        line={line}
                        label={<Translation id="TR_NS_TX_YOU_PAID" />}
                    />
                ))}
                {got.map((line, position) => (
                    <TransactionAmountBox
                        key={`got-${position}`}
                        line={line}
                        label={
                            <Translation
                                id={isFailed ? 'TR_NS_TX_YOU_WOULD_HAVE_GOT' : 'TR_NS_TX_YOU_GOT'}
                            />
                        }
                    />
                ))}
            </Column>
        );
    }

    const isApproval = kind === 'approve' || kind === 'revoke';

    return (
        <Column gap={8} alignItems="stretch">
            {amountLines.map((line, position) => (
                <TransactionAmountBox
                    key={position}
                    line={line}
                    note={isApproval ? <Translation id="TR_NS_TX_NO_FUNDS_MOVED" /> : undefined}
                />
            ))}
        </Column>
    );
};
