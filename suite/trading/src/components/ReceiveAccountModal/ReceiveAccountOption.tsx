import { useSelector } from 'react-redux';

import { AccountLabeling } from '@suite/account';
import { Address } from '@suite/address';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { getUnusedAddressFromAccount } from '@suite-common/trading';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectFiatFromCryptoValue,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { BASE_CURRENCY_ZERO, isUtxoBased } from '@suite-common/wallet-utils';
import { CardList, Column, Icon, Row, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

import { CryptoBalance } from '../CryptoBalance/CryptoBalance';

type ReceiveAccountOptionProps = {
    account: Account;
    isDisabled: boolean;
    onSelect: (account: Account) => void;
};

export const ReceiveAccountOption = ({
    account,
    isDisabled,
    onSelect,
}: ReceiveAccountOptionProps) => {
    const baseCurrency = useSelector(selectBaseCurrency);
    const fiatAmount = useSelector((state: FiatRatesRootState & WalletSettingsRootState) =>
        selectFiatFromCryptoValue(state, account.formattedBalance, account.symbol),
    );
    const { BaseCurrencyAmountFormatter } = useFormatters();

    const isUtxoBasedNetwork = isUtxoBased(account);
    const { address } = getUnusedAddressFromAccount(account);

    if (!address) {
        return null;
    }

    return (
        <CardList.Item
            data-testid={`@trading/receive-account-modal/option/suite/${account.accountType}/${account.symbol}/${account.index}`}
            paddingType="medium"
            onClick={isDisabled ? undefined : () => onSelect(account)}
            isDisabled={isDisabled}
        >
            <Row gap={12}>
                <TokenIcon size={24} networkSymbol={account.symbol} />

                <Column>
                    <Text
                        maxWidth={200}
                        as="div"
                        data-testid="@trading/receive-account-modal/option/suite/name"
                    >
                        <AccountLabeling
                            account={account}
                            accountTypeBadgeSize="small"
                            showAccountTypeBadge
                        />
                    </Text>
                    {!isUtxoBasedNetwork && (
                        <Address
                            value={address}
                            intent="neutral"
                            priority="secondary"
                            typographyStyle="body-sm"
                            isTruncated
                        />
                    )}
                </Column>
            </Row>

            <Row gap={12} alignItems="center">
                <Column alignItems="flex-end">
                    <CryptoBalance
                        value={account.formattedBalance}
                        networkSymbol={account.symbol}
                    />

                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <HiddenPlaceholder>
                            <BaseCurrencyAmountFormatter
                                value={fiatAmount ?? BASE_CURRENCY_ZERO}
                                currency={baseCurrency}
                            />
                        </HiddenPlaceholder>
                    </Text>
                </Column>

                {isUtxoBasedNetwork && (
                    <Icon as={CaretRightIcon} size={20} intent="neutral" priority="secondary" />
                )}
            </Row>
        </CardList.Item>
    );
};
