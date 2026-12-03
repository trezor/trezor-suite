import { useSelector } from 'react-redux';

import { AccountLabeling } from '@suite/account';
import { Address } from '@suite/address';
import { AssetItemBalance, AssetItemIdentityLayout } from '@suite/assets';
import { getUnusedAddressFromAccount } from '@suite-common/trading';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectFiatFromCryptoValue,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { BASE_CURRENCY_ZERO, isUtxoBased } from '@suite-common/wallet-utils';
import { CardList, Icon, Row } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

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
    const fiatAmount = useSelector((state: FiatRatesRootState & WalletSettingsRootState) =>
        selectFiatFromCryptoValue(state, account.formattedBalance, account.symbol),
    );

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
            <AssetItemIdentityLayout
                icon={<TokenIcon size={24} networkSymbol={account.symbol} />}
                data-testid="@trading/receive-account-modal/option/suite/name"
                primaryContent={
                    <AccountLabeling
                        account={account}
                        accountTypeBadgeSize="small"
                        showAccountTypeBadge
                    />
                }
                secondaryContent={
                    isUtxoBasedNetwork ? undefined : (
                        <Address
                            value={address}
                            intent="neutral"
                            priority="secondary"
                            typographyStyle="body-sm"
                            isTruncated
                        />
                    )
                }
            />

            <Row gap={12} alignItems="center">
                <AssetItemBalance
                    networkSymbol={account.symbol}
                    balance={{
                        cryptoAmount: account.formattedBalance,
                        fiatAmount: fiatAmount ?? BASE_CURRENCY_ZERO,
                    }}
                />

                {isUtxoBasedNetwork && (
                    <Icon as={CaretRightIcon} size={20} intent="neutral" priority="secondary" />
                )}
            </Row>
        </CardList.Item>
    );
};
