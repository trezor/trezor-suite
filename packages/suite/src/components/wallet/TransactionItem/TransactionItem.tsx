import { memo, useContext, useEffect } from 'react';

import styled from 'styled-components';

import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { AccountTransactionBaseAnchor, useAnchor } from '@suite/router';
import { type AccountType, type Network } from '@suite-common/wallet-config';
import {
    type Target,
    createTargets,
    createTokenTarget,
    getTransactionDisplay,
    selectAccountByKey,
    selectAccounts,
    selectIsPhishingTransaction,
    selectIsSuspiciousTransactionsBlurringEnabled,
    useDisplayBaseCurrency,
    useEvmNonceInfo,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    formatNetworkAmount,
    getPendingEvmNonceStatus,
    isChangeOutput,
    isSignedByAccount,
    isTransactionBumpable,
    isTransactionCancellable,
    isTxFeePaid,
} from '@suite-common/wallet-utils';
import { Button, Icon, Row, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { GaugeIcon, WarningIcon, XIcon } from '@trezor/icons';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { OutlineHighlight } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { TransactionIconCircle } from '#src/components/wallet/TransactionIconCircle/TransactionIconCircle';
import { SUBPAGE_NAV_HEIGHT } from '#src/constants/suite/layout';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EvmBumpFeeTooltip } from './EvmBumpFeeTooltip';
import { OwnAccountMoveContext } from './OwnAccountMoveContext';
import { TransactionAccountBadge } from './TransactionAccountBadge';
import { TransactionAmountLineRows } from './TransactionAmountLineRows';
import { TransactionHeading } from './TransactionHeading';
import { TransactionLayout } from './TransactionLayout';
import { CoinjoinRow, DepositRow, FeeRow, WithdrawalRow } from './TransactionRow';
import {
    TransactionRowSelectionContext,
    getTransactionRowKey,
} from './TransactionRowSelectionContext';
import { TransactionSubtitle } from './TransactionSubtitle/TransactionSubtitle';
import { findTransactionCounterpartyAccount } from './TransactionSubtitle/findTransactionCounterpartyAccount';
import { TransactionTargetsList } from './TransactionTarget/TransactionTargetsList';
import { sortTargetsReceivedFirst } from './TransactionTarget/sortTargetsReceivedFirst';

const Wrapper = styled.div<{ $isSelected: boolean }>`
    /* height of secondary panel and a gap between transactions and graph */
    scroll-margin-top: calc(${SUBPAGE_NAV_HEIGHT} + 115px);
    scroll-margin-bottom: 16px;
    border-radius: 16px;
    outline: ${({ $isSelected, theme }) =>
        $isSelected ? `2px solid ${theme.elementBorderFocusRing}` : 'none'};
`;

type OpenModalParams = {
    flow: 'detail' | 'bump-fee' | 'cancel-transaction';
};

type TransactionItemProps = {
    transaction: WalletAccountTransaction;
    isPending: boolean;
    isActionDisabled?: boolean; // Used in "chained transactions" transaction detail modal
    accountKey: AccountKey;
    network: Network;
    accountType: AccountType;
    disableBumpFee?: boolean;
    index: number;
    isAccountShown?: boolean;
    onTransactionDetailOpen?: (transaction: WalletAccountTransaction) => void;
};

export const TransactionItem = memo(
    ({
        transaction,
        accountKey,
        isActionDisabled,
        isPending,
        network,
        accountType,
        disableBumpFee,
        index,
        isAccountShown = false,
        onTransactionDetailOpen,
    }: TransactionItemProps) => {
        const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(transaction.symbol);

        const account = useSelector(state => selectAccountByKey(state, accountKey));

        const networkFeatures = network.accountTypes[accountType]?.features ?? network.features;

        const { dispatch } = useServices(injectDispatch);
        const rowSelection = useContext(TransactionRowSelectionContext);
        const ownAccountMove = useContext(OwnAccountMoveContext);
        const allAccounts = useSelector(selectAccounts);
        const registerRow = rowSelection?.registerRow;

        useEffect(
            () => registerRow?.({ accountKey, txid: transaction.txid }),
            [accountKey, registerRow, transaction.txid],
        );

        const { anchorRef, shouldHighlight } = useAnchor(
            `${AccountTransactionBaseAnchor}/${transaction.txid}`,
        );

        const { type } = transaction;

        const fee = formatNetworkAmount(transaction.fee, transaction.symbol);
        const showFeeRow = isTxFeePaid(transaction);

        const isTxCancellable = isTransactionCancellable(transaction, isPending, networkFeatures);

        const isTxBumpable =
            !isActionDisabled && isTransactionBumpable(transaction, networkFeatures);

        // Fetched once (on mount) from the backend rather than derived from the account's local
        // sync state, so a stuck/gapped nonce is found using the account's real confirmed nonce as
        // the counting base instead of local data that can itself be incomplete or stale — see
        // useEvmNonceInfo.
        const nonceAccount = account?.networkType === 'ethereum' ? account : undefined;
        const { nonceInfo: fetchedNonceInfo } = useEvmNonceInfo(nonceAccount);

        const evmNonce =
            network.networkType === 'ethereum' ? transaction.ethereumSpecific?.nonce : undefined;

        // Gated on `isSignedByAccount` to match the filter `getEvmNonceInfo` uses when building
        // `fetchedNonceInfo` — a tx it doesn't count (e.g. a stranger's transfer out of the account,
        // which carries that stranger's nonce) isn't reflected in those bounds, so comparing its
        // nonce against them would produce a false gap/superseded reading.
        const pendingEvmNonce = isPending && isSignedByAccount(transaction) ? evmNonce : undefined;

        // A pending EVM tx can be stuck two ways: its nonce is above the next free nonce (a lower
        // nonce is missing — a gap), or below the confirmed nonce (that slot was already mined by
        // another tx — superseded). Either way it won't confirm; `nextNonce` is the nonce to
        // re-send with to unblock it.
        const nonceStatus =
            pendingEvmNonce !== undefined && fetchedNonceInfo
                ? getPendingEvmNonceStatus(pendingEvmNonce, fetchedNonceInfo)
                : 'ok';

        // Bumping the fee, or cancelling, both re-send at this same nonce, which does nothing when
        // that nonce can never confirm (gapped) or already did under another tx (superseded) — a
        // cancel attempt on a superseded nonce would just be rejected by the network as "nonce too
        // low".
        const isBumpFeeDisabled = disableBumpFee || nonceStatus !== 'ok';
        const isCancelDisabled = nonceStatus !== 'ok';

        const renderNonceWarning = () => {
            if (nonceStatus === 'ok' || !fetchedNonceInfo) return null;

            const values = { nonce: fetchedNonceInfo.nextNonce };
            if (nonceStatus === 'superseded')
                return <Translation id="TR_PENDING_NONCE_SUPERSEDED_WARNING" values={values} />;

            return <Translation id="TR_BUMP_FEE_NONCE_GAP_WARNING" values={values} />;
        };
        const nonceWarning = renderNonceWarning();

        const openTxDetailsModal = ({ flow }: OpenModalParams) => {
            if (isActionDisabled) return; // open explorer
            if (flow === 'detail') {
                onTransactionDetailOpen?.(transaction);
            }

            // A list with its own place for details takes over; fee changes keep Suite's flows.
            if (flow === 'detail' && rowSelection !== null) {
                rowSelection.onRowSelect({ accountKey, txid: transaction.txid });

                return;
            }
            dispatch(
                openModal({
                    type: 'transaction-detail',
                    txid: transaction.txid,
                    descriptor: transaction.descriptor,
                    symbol: transaction.symbol,
                    deviceState: transaction.deviceState,
                    flow,
                    // The tx list is the only entry point that reflects a cancel; enable the button here.
                    showCancelButton: true,
                }),
            );
        };
        const { isPhishing: isPhishingTransaction, detectorId: phishingDetectorId } = useSelector(
            state => selectIsPhishingTransaction(state, transaction.txid, accountKey),
        );
        const isBlurringEnabled = useSelector(state =>
            selectIsSuspiciousTransactionsBlurringEnabled(state, transaction.symbol),
        );

        // The one classifier every surface shares: the icon, the label, the subtitle and the
        // treatment of the amounts below all come from it.
        const display = getTransactionDisplay({
            transaction,
            isSuspicious: isPhishingTransaction,
            accountTokens: account?.tokens,
        });
        const { amountTreatment } = display;

        // A token sent to self is left out of the targets, as it used to show with a sign. The
        // classifier shows what such a transaction moved unsigned, so it gets its row back.
        const selfTokenTargets =
            amountTreatment === 'neutral'
                ? transaction.tokens.filter(token => token.type === 'self').map(createTokenTarget)
                : [];
        const targets = account
            ? [...createTargets({ transaction, account }), ...selfTokenTargets]
            : [];
        // The backend hides the change of a transaction, except when every output of a
        // transaction sent to self is change. Those then follow the outputs that are not.
        const isChangeTarget = (target: Target) =>
            target.type === 'target' && isChangeOutput(account?.addresses, target.payload);
        const allOutputs =
            amountTreatment === 'signed'
                ? sortTargetsReceivedFirst({ targets, transactionType: type })
                : targets.toSorted((a, b) => Number(isChangeTarget(a)) - Number(isChangeTarget(b)));
        // In a plain transfer an output to the account itself shows what it received, unsigned.
        const areOwnOutputAmountsShown = display.kind === 'sent' || display.kind === 'sentToSelf';

        // Amounts that are not among the transfers of the transaction, e.g. an allowance or an
        // unstaked amount. What was received goes above the targets, the rest below them.
        const derivedLines = display.amountLines.filter(line => line.isDerived);
        const receivedDerivedLines = derivedLines.filter(line => line.sign === 'positive');
        const otherDerivedLines = derivedLines.filter(line => line.sign !== 'positive');
        const isBlurred = isPhishingTransaction && isBlurringEnabled;

        const dataTestBase = `@transaction-item/${index}${
            transaction.deadline ? '/prepending' : ''
        }`;

        // A transfer between two of the user's own accounts is one transaction seen from both. A
        // list that shows the sending account too already has its row, so this one steps aside.
        const ownCounterparty =
            ownAccountMove === null
                ? undefined
                : findTransactionCounterpartyAccount({
                      transaction,
                      kind: display.kind,
                      accountKey,
                      accounts: allAccounts,
                  });
        const sendingAccount =
            ownCounterparty?.direction === 'from' ? ownCounterparty.account : undefined;

        if (
            ownAccountMove !== null &&
            sendingAccount !== undefined &&
            ownAccountMove.listedAccountKeys.has(sendingAccount.key)
        ) {
            return null;
        }

        return (
            <Wrapper
                ref={anchorRef}
                data-testid="@wallet/transaction-item"
                data-transaction-row={getTransactionRowKey({ accountKey, txid: transaction.txid })}
                // Focus returns to the row when the details it opened are closed.
                tabIndex={rowSelection === null ? undefined : -1}
                $isSelected={
                    rowSelection?.selected?.accountKey === accountKey &&
                    rowSelection.selected.txid === transaction.txid
                }
            >
                <OutlineHighlight shouldHighlight={shouldHighlight}>
                    <TransactionLayout
                        onClick={() => openTxDetailsModal({ flow: 'detail' })}
                        subtitle={
                            <Row gap={4} flexWrap="wrap">
                                <TransactionSubtitle
                                    transaction={transaction}
                                    display={display}
                                    accountKey={accountKey}
                                />
                                {/* A move already names both of its accounts. */}
                                {isAccountShown &&
                                    account !== null &&
                                    ownCounterparty === undefined && (
                                        <TransactionAccountBadge account={account} />
                                    )}
                                {nonceWarning && (
                                    <Tooltip content={nonceWarning}>
                                        <Icon as={WarningIcon} size={16} intent="warning" />
                                    </Tooltip>
                                )}
                            </Row>
                        }
                        heading={
                            <TransactionHeading
                                transaction={transaction}
                                display={display}
                                isPending={isPending}
                                isOwnAccountMove={ownCounterparty !== undefined}
                                phishingDetectorId={phishingDetectorId}
                                dataTestBase={dataTestBase}
                            />
                        }
                        icon={
                            <TransactionIconCircle
                                icon={display.icon}
                                intent={display.intent}
                                isPending={isPending}
                                badgeAsset={display.badgeAsset}
                            />
                        }
                        actions={
                            (isTxBumpable || isTxCancellable) && (
                                <Row gap={12}>
                                    {isTxBumpable && (
                                        <Tooltip
                                            content={
                                                <EvmBumpFeeTooltip
                                                    isDisabled={isBumpFeeDisabled}
                                                    nonce={evmNonce}
                                                />
                                            }
                                            isActive={isBumpFeeDisabled || evmNonce !== undefined}
                                        >
                                            <Button
                                                intent="neutral"
                                                priority="secondary"
                                                iconLeft={GaugeIcon}
                                                onClick={e => {
                                                    openTxDetailsModal({
                                                        flow: 'bump-fee',
                                                    });
                                                    e.stopPropagation();
                                                }}
                                                isDisabled={isBumpFeeDisabled}
                                                data-testid="@transaction-item/bump-fee-button"
                                                size="medium"
                                            >
                                                <Translation id="TR_BUMP_FEE" />
                                            </Button>
                                        </Tooltip>
                                    )}
                                    {isTxCancellable && (
                                        <Button
                                            intent="neutral"
                                            priority="secondary"
                                            iconLeft={XIcon}
                                            onClick={e => {
                                                openTxDetailsModal({
                                                    flow: 'cancel-transaction',
                                                });
                                                e.stopPropagation();
                                            }}
                                            isDisabled={isCancelDisabled}
                                            size="medium"
                                        >
                                            <Translation id="TR_CANCEL_TX" />
                                        </Button>
                                    )}
                                </Row>
                            )
                        }
                    >
                        <TransactionAmountLineRows
                            lines={receivedDerivedLines}
                            transaction={transaction}
                            display={display}
                            useFiatValues={shallDisplayBaseCurrency}
                            isBlurred={isBlurred}
                        />

                        {type !== 'unknown' && allOutputs.length ? (
                            <TransactionTargetsList
                                transaction={transaction}
                                allOutputs={allOutputs}
                                isActionDisabled={isActionDisabled}
                                accountKey={accountKey}
                                isPhishingTransaction={isPhishingTransaction}
                                amountTreatment={amountTreatment}
                                areOwnOutputAmountsShown={areOwnOutputAmountsShown}
                            />
                        ) : null}

                        <TransactionAmountLineRows
                            lines={otherDerivedLines}
                            transaction={transaction}
                            display={display}
                            useFiatValues={shallDisplayBaseCurrency}
                            isBlurred={isBlurred}
                        />

                        {type === 'joint' && (
                            <CoinjoinRow
                                transaction={transaction}
                                useFiatValues={shallDisplayBaseCurrency}
                            />
                        )}

                        {transaction.cardanoSpecific?.withdrawal && (
                            <WithdrawalRow
                                transaction={transaction}
                                useFiatValues={shallDisplayBaseCurrency}
                            />
                        )}

                        {transaction.cardanoSpecific?.deposit && (
                            <DepositRow
                                transaction={transaction}
                                useFiatValues={shallDisplayBaseCurrency}
                            />
                        )}

                        {showFeeRow && (
                            <FeeRow
                                fee={fee}
                                transaction={transaction}
                                useFiatValues={shallDisplayBaseCurrency}
                            />
                        )}
                    </TransactionLayout>
                </OutlineHighlight>
            </Wrapper>
        );
    },
);
