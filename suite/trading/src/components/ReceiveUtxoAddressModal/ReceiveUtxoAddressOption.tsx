import { useSelector } from 'react-redux';

import { Address } from '@suite/address';
import { useFormatters } from '@suite-common/formatters';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectFiatFromCryptoValue,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { BASE_CURRENCY_ZERO, asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { type Address as BlockchainLinkAddress } from '@trezor/blockchain-link-types';
import { CardList, Column, Row, Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { CryptoBalance } from '../CryptoBalance/CryptoBalance';

type ReceiveUtxoAddressOptionProps = {
    account: Account;
    address: BlockchainLinkAddress;
    label: string | undefined;
    onSelect: (address: string) => void;
};

export const ReceiveUtxoAddressOption = ({
    account,
    address,
    label,
    onSelect,
}: ReceiveUtxoAddressOptionProps) => {
    const network = getNetwork(account.symbol);
    const balanceInUnits = subunitsToUnits({
        value: asAmountSubunit(new BigNumber(address.received ?? '0')),
        symbol: account.symbol,
        decimals: network.decimals,
    });

    const baseCurrency = useSelector(selectBaseCurrency);
    const fiatAmount = useSelector((state: FiatRatesRootState & WalletSettingsRootState) =>
        selectFiatFromCryptoValue(state, balanceInUnits, account.symbol),
    );
    const { BaseCurrencyAmountFormatter } = useFormatters();

    return (
        <CardList.Item
            data-testid="@trading/bitcoin-receive-address-modal/option"
            paddingType="medium"
            onClick={() => onSelect(address.address)}
        >
            <Row
                width="100%"
                minHeight={44}
                gap={12}
                alignItems="center"
                justifyContent="space-between"
            >
                <Column alignItems="flex-start" flex="1" minWidth={0}>
                    {label ? (
                        <Text as="div" typographyStyle="body-md" ellipsisLineCount={1}>
                            {label}
                        </Text>
                    ) : (
                        <Address isTruncated value={address.address} />
                    )}
                </Column>

                {!!address.received && address.received !== '0' && (
                    <Column alignItems="flex-end">
                        <CryptoBalance
                            value={balanceInUnits.toString()}
                            networkSymbol={account.symbol}
                        />
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <BaseCurrencyAmountFormatter
                                value={fiatAmount ?? BASE_CURRENCY_ZERO}
                                currency={baseCurrency}
                            />
                        </Text>
                    </Column>
                )}
            </Row>
        </CardList.Item>
    );
};
