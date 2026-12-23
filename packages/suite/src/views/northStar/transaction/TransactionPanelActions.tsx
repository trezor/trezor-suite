import { useExternalLink } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import { type TransactionDisplay } from '@suite-common/wallet-core';
import { Button, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowSquareOutIcon, GaugeIcon, RepeatIcon, XIcon } from '@trezor/icons';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

type TransactionPanelActionsProps = {
    transaction: WalletAccountTransaction;
    display: TransactionDisplay;
    explorerUrl: string | undefined;
    canSpeedUp: boolean;
    canCancel: boolean;
};

type FeeFlow = 'bump-fee' | 'cancel-transaction';

/**
 * Speed up and Cancel open Suite's existing flows, under the same conditions as before. The
 * explorer link is always there.
 */
export const TransactionPanelActions = ({
    transaction,
    display,
    explorerUrl,
    canSpeedUp,
    canCancel,
}: TransactionPanelActionsProps) => {
    const { dispatch } = useServices(injectDispatch);
    const explorerLink = useExternalLink(explorerUrl);

    const openFeeFlow = (flow: FeeFlow) =>
        dispatch(
            openModal({
                type: 'transaction-detail',
                txid: transaction.txid,
                descriptor: transaction.descriptor,
                symbol: transaction.symbol,
                deviceState: transaction.deviceState,
                flow,
                showCancelButton: true,
            }),
        );

    // A failed swap was recognised as a swap before it failed only when it has both legs.
    const isFailedSwap =
        display.kind === 'failed' &&
        display.amountLines.some(line => line.sign === 'negative') &&
        display.amountLines.some(line => line.sign === 'positive');

    return (
        <Column gap={8} alignItems="stretch" data-testid="@north-star/transaction/actions">
            {canSpeedUp && (
                <Button
                    intent="neutral"
                    priority="secondary"
                    iconLeft={GaugeIcon}
                    onClick={() => openFeeFlow('bump-fee')}
                    data-testid="@north-star/transaction/speed-up"
                >
                    <Translation id="TR_NS_TX_SPEED_UP" />
                </Button>
            )}
            {canCancel && (
                <Button
                    intent="neutral"
                    priority="secondary"
                    iconLeft={XIcon}
                    onClick={() => openFeeFlow('cancel-transaction')}
                    data-testid="@north-star/transaction/cancel"
                >
                    <Translation id="TR_NS_TX_CANCEL" />
                </Button>
            )}
            {isFailedSwap && (
                <Button
                    intent="neutral"
                    priority="secondary"
                    iconLeft={RepeatIcon}
                    onClick={() => dispatch(gotoThunk({ routeName: 'wallet-trading-exchange' }))}
                    data-testid="@north-star/transaction/retry-swap"
                >
                    <Translation id="TR_NS_TX_RETRY_SWAP" />
                </Button>
            )}
            {explorerLink !== undefined && (
                <Button
                    intent="neutral"
                    priority="secondary"
                    iconRight={ArrowSquareOutIcon}
                    href={explorerLink}
                    target="_blank"
                    data-testid="@north-star/transaction/explorer"
                >
                    <Translation id="TR_NS_TX_OPEN_EXPLORER" />
                </Button>
            )}
        </Column>
    );
};
