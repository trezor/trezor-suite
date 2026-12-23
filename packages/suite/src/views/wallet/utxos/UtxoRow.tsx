import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, useTranslation } from '@suite/intl';
import { AddressFormatter } from '@suite-common/formatters';
import { type Account } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { Badge, Column, Icon, IconButton, InfoItem, Row, Table, Text } from '@trezor/components';
import { type AccountUtxo } from '@trezor/connect';
import { ArrowDownLeftIcon, CaretDownIcon, CaretRightIcon, ChangeIcon } from '@trezor/icons';

import { FormattedDate } from '#src/components/suite/FormattedDate';

import { UtxoLabel } from './UtxoLabel';

type UtxoRowProps = {
    output: AccountUtxo;
    account: Account;
    label?: string;
    blockTime?: number;
    showValue: boolean;
    isExpanded: boolean;
    onToggle: () => void;
};

export const UtxoRow = ({
    output,
    account,
    label,
    blockTime,
    showValue,
    isExpanded,
    onToggle,
}: UtxoRowProps) => {
    const { translationString } = useTranslation();
    const { symbol } = account;
    const isChange = output.path.split('/').at(-2) === '1';
    const isPending = output.confirmations === 0;
    const amount = formatNetworkAmount(output.amount, symbol);
    const address = AddressFormatter.format(output.address, { format: 'long', isChunked: false });

    return (
        <>
            <Table.Row onClick={onToggle} data-testid="@wallet/utxos/row">
                <Table.Cell>
                    <Row gap={8}>
                        <Icon
                            as={isChange ? ChangeIcon : ArrowDownLeftIcon}
                            size={18}
                            intent={isChange ? 'neutral' : 'brand'}
                        />
                        <HiddenPlaceholder value={address} />
                    </Row>
                </Table.Cell>
                <Table.Cell>
                    <UtxoLabel account={account} output={output} label={label} />
                </Table.Cell>
                <Table.Cell>
                    <Translation id={isChange ? 'TR_UTXO_CHANGE' : 'TR_RECEIVED'} />
                </Table.Cell>
                <Table.Cell>
                    <Text intent="neutral" priority="secondary" textWrap="nowrap">
                        {isPending && <Translation id="TR_UNCONFIRMED_TX" />}
                        {!isPending && !!blockTime && (
                            <FormattedDate date month="short" value={blockTime * 1000} />
                        )}
                        {!isPending && !blockTime && (
                            <Translation
                                id="TR_UTXO_BLOCK"
                                values={{ height: output.blockHeight }}
                            />
                        )}
                    </Text>
                </Table.Cell>
                <Table.Cell align="end">
                    <Text textWrap="nowrap">
                        <FormattedCryptoAmount value={amount} networkSymbol={symbol} />
                    </Text>
                </Table.Cell>
                {showValue && (
                    <Table.Cell align="end">
                        <Text textWrap="nowrap" typographyStyle="body-md-strong">
                            <BaseCurrencyValue amount={amount} symbol={symbol}>
                                {({ value }) => value ?? <>—</>}
                            </BaseCurrencyValue>
                        </Text>
                    </Table.Cell>
                )}
                <Table.Cell align="end" padding={{ right: 12 }}>
                    <IconButton
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        icon={isExpanded ? CaretDownIcon : CaretRightIcon}
                        aria-label={translationString(isExpanded ? 'TR_COLLAPSE' : 'TR_EXPAND')}
                        tooltip={{ isActive: false }}
                        onClick={event => {
                            event.stopPropagation();
                            onToggle();
                        }}
                    />
                </Table.Cell>
            </Table.Row>
            {isExpanded && (
                <Table.Row
                    hasBorderTop={false}
                    isHighlightedOnHover={false}
                    data-testid="@wallet/utxos/details"
                >
                    <Table.Cell colSpan={showValue ? 7 : 6}>
                        <Column gap={12} width="100%">
                            <InfoItem label={<Translation id="TR_ADDRESS" />}>
                                <Text overflowWrap="anywhere" isTabular>
                                    <HiddenPlaceholder value={output.address} />
                                </Text>
                            </InfoItem>
                            <InfoItem label={<Translation id="TR_TXID" />}>
                                <Text overflowWrap="anywhere" isTabular>
                                    <HiddenPlaceholder value={output.txid} />
                                </Text>
                            </InfoItem>
                            <Row gap={32} flexWrap="wrap">
                                <InfoItem
                                    width="auto"
                                    label={<Translation id="TR_UTXO_OUTPUT_INDEX" />}
                                >
                                    <HiddenPlaceholder value={output.vout} />
                                </InfoItem>
                                <InfoItem
                                    width="auto"
                                    label={<Translation id="TR_ACCOUNT_DETAILS_PATH_HEADER" />}
                                >
                                    <HiddenPlaceholder value={output.path} />
                                </InfoItem>
                                <Badge intent={isPending ? 'neutral' : 'brand'}>
                                    <Translation
                                        id={isPending ? 'TR_UNCONFIRMED_TX' : 'TR_CONFIRMED_TX'}
                                    />
                                </Badge>
                            </Row>
                        </Column>
                    </Table.Cell>
                </Table.Row>
            )}
        </>
    );
};
