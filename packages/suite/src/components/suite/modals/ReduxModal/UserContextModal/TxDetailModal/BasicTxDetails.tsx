import { FormattedNumber } from 'react-intl';

import { useExternalLink } from '@suite/external-links';
import { FeeRate } from '@suite/fees';
import { Translation } from '@suite/intl';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type Network } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import { type PendingEvmNonceStatus, getFeeRate } from '@suite-common/wallet-utils';
import {
    Badge,
    BlurUrls,
    Card,
    Divider,
    Grid,
    H3,
    Icon,
    IconButton,
    InfoItem,
    type InfoItemProps,
    Link,
    Row,
    Text,
    Tooltip,
} from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { copyToClipboard } from '@trezor/dom-utils';
import {
    CalendarIcon,
    CodeIcon,
    CopyIcon,
    CubeIcon,
    FingerprintIcon,
    GasPumpIcon,
    PencilIcon,
    PlugsConnectedIcon,
    ReceiptIcon,
    TagIcon,
    WarningIcon,
} from '@trezor/icons';
import { fromWei, getEffectiveGasPrice, isEip1559 } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { FormattedDateWithBullet } from '#src/components/suite/FormattedDateWithBullet';
import { TransactionIconCircle } from '#src/components/wallet/TransactionIconCircle/TransactionIconCircle';
import { TransactionLabel } from '#src/components/wallet/TransactionLabel/TransactionLabel';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useTransactionDisplay } from '#src/hooks/wallet/useTransactionDisplay';

// XRP and Stellar group transactions into ledgers, and their explorers call them that.
const LEDGER_NETWORK_TYPES: readonly Network['networkType'][] = ['ripple', 'stellar'];

const Item = ({ label, icon, children }: Partial<InfoItemProps>) => (
    <InfoItem
        label={label}
        icon={icon}
        labelWidth={135}
        typographyStyle="body-xs"
        direction="row"
        verticalAlignment="start"
        ellipsisLineCount={2}
    >
        <Text as="div" typographyStyle="body-xs">
            {children}
        </Text>
    </InfoItem>
);

type BasicTxDetailsProps = {
    tx: WalletAccountTransaction;
    accountKey: AccountKey;
    network: Network;
    explorerUrl: string;
    explorerUrlQueryString?: string;
    // The explorer page of the block the transaction is in, when the explorer has one.
    blockUrl?: string;
    // Whether this tx's own nonce is stuck (gapped or already superseded) — see useEvmNonceInfo.
    nonceStatus?: PendingEvmNonceStatus;
    nextNonce?: number;
};

export const BasicTxDetails = ({
    tx,
    accountKey,
    network,
    explorerUrl,
    explorerUrlQueryString,
    blockUrl,
    nonceStatus,
    nextNonce,
}: BasicTxDetailsProps) => {
    const { dispatch } = useServices(injectDispatch);

    const { isBelowTablet } = useLayoutSize();
    const explorerLink = useExternalLink(`${explorerUrl}${tx.txid}${explorerUrlQueryString ?? ''}`);
    const blockLink = useExternalLink(blockUrl);
    // The header shows what the list row shows: both render the output of the same classifier.
    const display = useTransactionDisplay({ transaction: tx, accountKey });

    // A transaction is either waiting for a block or in one. How deep it is buried is not shown.
    const isConfirmed = !display.isPending;
    const isFailed = display.kind === 'failed';
    const blockHeight =
        isConfirmed && tx.blockHeight !== undefined && tx.blockHeight > 0
            ? tx.blockHeight
            : undefined;

    const onTxIdCopy = () => {
        copyToClipboard(tx.txid);
        dispatch(notificationsActions.addToast({ type: 'copy-to-clipboard' }));
    };

    return (
        <Card>
            <Row gap={12}>
                <TransactionIconCircle
                    icon={display.icon}
                    intent={display.intent}
                    isPending={display.isPending}
                    badgeAsset={display.badgeAsset}
                />

                <H3 ellipsisLineCount={1}>
                    <TransactionLabel
                        transaction={tx}
                        display={display}
                        isPending={display.isPending}
                    />
                </H3>

                <Row gap={4} margin={{ left: 'auto' }}>
                    {isFailed && (
                        <Badge intent="critical" data-testid="@modal/tx-details/failed">
                            <Translation id="TR_TX_STATUS_FAILED" />
                        </Badge>
                    )}
                    {!isFailed && isConfirmed && (
                        <Badge intent="brand" data-testid="@modal/tx-details/confirmed">
                            <Translation id="TR_CONFIRMED_TX" />
                        </Badge>
                    )}
                    {!isFailed && !isConfirmed && (
                        <Badge intent="warning" data-testid="@modal/tx-details/unconfirmed">
                            <Translation id="TR_TX_STATUS_PENDING" />
                        </Badge>
                    )}
                </Row>
            </Row>

            <Divider />

            <Grid columns={isBelowTablet ? 1 : 2} columnGap={32} rowGap={12} forceEqualColumns>
                {/* MINED TIME */}
                <Item
                    label={
                        isConfirmed ? (
                            <Translation id="TR_MINED_TIME" />
                        ) : (
                            <Translation id="TR_FIRST_SEEN" />
                        )
                    }
                    icon={CalendarIcon}
                >
                    {tx.blockTime ? (
                        <FormattedDateWithBullet value={new Date(tx.blockTime * 1000)} />
                    ) : (
                        <Translation id="TR_UNKNOWN_CONFIRMATION_TIME" />
                    )}
                </Item>

                {blockHeight !== undefined && (
                    <Item
                        label={
                            <Translation
                                id={
                                    LEDGER_NETWORK_TYPES.includes(network.networkType)
                                        ? 'TR_TX_LEDGER'
                                        : 'TR_TX_BLOCK'
                                }
                            />
                        }
                        icon={CubeIcon}
                    >
                        {blockLink ? (
                            <Link href={blockLink} data-testid="@tx-detail/block-value">
                                <FormattedNumber value={blockHeight} />
                            </Link>
                        ) : (
                            <span data-testid="@tx-detail/block-value">
                                <FormattedNumber value={blockHeight} />
                            </span>
                        )}
                    </Item>
                )}

                {/* Fee level */}
                {network.networkType === 'bitcoin' && (
                    <Item label={<Translation id="TR_FEE_RATE" />} icon={ReceiptIcon}>
                        {/* tx.feeRate was added in @trezor/blockchain-link 2.1.5 meaning that users
                            might have locally saved old transactions without this field. since we
                            cant reliably migrate this data, we are keeping old way of displaying feeRate in place */}
                        <FeeRate
                            feeRate={tx?.feeRate ? tx.feeRate : getFeeRate(tx)}
                            networkType="bitcoin"
                        />
                    </Item>
                )}

                {/* Ethereum */}
                {network.networkType === 'ethereum' && tx.ethereumSpecific && (
                    <>
                        <Item label={<Translation id="TR_NONCE" />} icon={ReceiptIcon}>
                            <Row gap={4}>
                                {tx.ethereumSpecific?.nonce}
                                {nonceStatus && nonceStatus !== 'ok' && (
                                    <Tooltip
                                        content={
                                            nonceStatus === 'superseded' ? (
                                                <Translation
                                                    id="TR_PENDING_NONCE_SUPERSEDED_WARNING"
                                                    values={{ nonce: nextNonce }}
                                                />
                                            ) : (
                                                <Translation
                                                    id="TR_BUMP_FEE_NONCE_GAP_WARNING"
                                                    values={{ nonce: nextNonce }}
                                                />
                                            )
                                        }
                                    >
                                        <Icon as={WarningIcon} size={16} intent="warning" />
                                    </Tooltip>
                                )}
                            </Row>
                        </Item>

                        <Item
                            label={
                                <Translation
                                    id={
                                        tx.ethereumSpecific.gasUsed
                                            ? 'TR_GAS_LIMIT_AND_USAGE'
                                            : 'TR_GAS_LIMIT'
                                    }
                                />
                            }
                            icon={GasPumpIcon}
                        >
                            {tx.ethereumSpecific.gasLimit}
                            {tx.ethereumSpecific.gasUsed && tx.ethereumSpecific.gasLimit && (
                                <>
                                    {' / '}
                                    {tx.ethereumSpecific.gasUsed} (
                                    {new BigNumber(tx.ethereumSpecific.gasUsed)
                                        .div(tx.ethereumSpecific.gasLimit)
                                        .multipliedBy(100)
                                        .toFixed(2)}
                                    %)
                                </>
                            )}
                        </Item>

                        <Item label={<Translation id="TR_GAS_PRICE" />} icon={GasPumpIcon}>
                            {isConfirmed || !isEip1559(tx.ethereumSpecific) ? (
                                <FeeRate
                                    feeRate={fromWei(
                                        getEffectiveGasPrice(tx.ethereumSpecific),
                                    ).toGwei()}
                                    networkType="ethereum"
                                    preserveDecimals
                                />
                            ) : (
                                <Translation id="TR_TX_STATUS_PENDING" />
                            )}
                        </Item>

                        {tx.ethereumSpecific.maxFeePerGas && (
                            <>
                                <Item
                                    label={<Translation id="TR_MAX_FEE_PER_GAS" />}
                                    icon={GasPumpIcon}
                                >
                                    <FeeRate
                                        feeRate={fromWei(
                                            tx.ethereumSpecific?.maxFeePerGas ?? '0',
                                        ).toGwei()}
                                        networkType="ethereum"
                                        preserveDecimals
                                    />
                                </Item>

                                <Item
                                    label={<Translation id="TR_BLOCK_BASE_FEE" />}
                                    icon={GasPumpIcon}
                                >
                                    {isConfirmed ? (
                                        <FeeRate
                                            feeRate={fromWei(
                                                tx.ethereumSpecific.baseFeePerGas || '0',
                                            ).toGwei()}
                                            networkType="ethereum"
                                            preserveDecimals
                                        />
                                    ) : (
                                        <Translation id="TR_TX_STATUS_PENDING" />
                                    )}
                                </Item>

                                <Item
                                    label={<Translation id="TR_MAX_PRIORITY_FEE_PER_GAS" />}
                                    icon={GasPumpIcon}
                                >
                                    <FeeRate
                                        feeRate={fromWei(
                                            tx.ethereumSpecific?.maxPriorityFeePerGas ?? '0',
                                        ).toGwei()}
                                        networkType="ethereum"
                                        preserveDecimals
                                    />
                                </Item>
                            </>
                        )}
                    </>
                )}

                {tx.rippleSpecific && (
                    <Item label={<Translation id="DESTINATION_TAG_SHORT" />} icon={TagIcon}>
                        {tx.rippleSpecific.destinationTag ?? '-'}
                    </Item>
                )}

                {tx.stellarSpecific?.memo && (
                    <Item label={<Translation id="MEMO" />} icon={TagIcon}>
                        <BlurUrls
                            tooltipContent={<Translation id="TR_URL_IN_TOKEN" />}
                            text={tx.stellarSpecific.memo}
                        />
                    </Item>
                )}

                {tx.solanaSpecific?.memo && (
                    <Item label={<Translation id="MEMO" />} icon={TagIcon}>
                        <BlurUrls
                            tooltipContent={<Translation id="TR_URL_IN_TOKEN" />}
                            text={tx.solanaSpecific.memo}
                        />
                    </Item>
                )}

                {/* The row label is a short verb, so the raw contract method is named here. */}
                {display.method !== undefined && (
                    <Item label={<Translation id="TR_TX_METHOD" />} icon={CodeIcon}>
                        <BlurUrls
                            tooltipContent={<Translation id="TR_URL_IN_TOKEN" />}
                            text={display.method}
                        />
                    </Item>
                )}

                {display.protocol !== undefined && (
                    <Item label={<Translation id="TR_PROTOCOL" />} icon={PlugsConnectedIcon}>
                        {display.protocol}
                    </Item>
                )}

                {/* TX ID */}
                <Item label={<Translation id="TR_TXID" />} icon={FingerprintIcon}>
                    <Tooltip
                        content={
                            <Row gap={8}>
                                {tx.txid}
                                <IconButton
                                    icon={CopyIcon}
                                    size="small"
                                    intent="neutral"
                                    priority="secondary"
                                    onClick={onTxIdCopy}
                                    tooltip={{ isActive: false }}
                                />
                            </Row>
                        }
                    >
                        <Link
                            href={explorerLink}
                            data-testid="@tx-detail/txid-value"
                            overflowWrap="anywhere"
                        >
                            {tx.txid}
                        </Link>
                    </Tooltip>
                </Item>

                {tx.tronSpecific?.energyUsage && (
                    <Item label={<Translation id="TR_TRON_ENERGY" />} icon={GasPumpIcon}>
                        {tx.tronSpecific.energyUsage}
                    </Item>
                )}

                {tx.tronSpecific?.bandwidthUsage && (
                    <Item label={<Translation id="TR_TRON_BANDWIDTH" />} icon={GasPumpIcon}>
                        {tx.tronSpecific.bandwidthUsage}
                    </Item>
                )}

                {tx.tronSpecific?.note && (
                    <Item label={<Translation id="TR_TRON_NOTE" />} icon={PencilIcon}>
                        {tx.tronSpecific.note}
                    </Item>
                )}
            </Grid>
        </Card>
    );
};
