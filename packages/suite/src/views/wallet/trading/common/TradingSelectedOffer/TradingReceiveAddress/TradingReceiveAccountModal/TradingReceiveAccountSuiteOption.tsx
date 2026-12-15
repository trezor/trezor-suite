import { AccountLabeling } from '@suite/account';
import { Address } from '@suite/address';
import { AssetItemBalance, AssetItemIdentityLayout } from '@suite/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { getUnusedAddressFromAccount } from '@suite-common/trading';
import { selectFiatFromCryptoValue, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { BASE_CURRENCY_ZERO, isUtxoBased } from '@suite-common/wallet-utils';
import { Icon, Row } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { TradingReceiveOptionRow } from '#src/views/wallet/trading/common/TradingSelectedOffer/TradingReceiveAddress/TradingReceiveOptionRow';
import { useReceiveAddressModalControls } from '#src/views/wallet/trading/common/TradingSelectedOffer/TradingReceiveAddress/useReceiveAddressModalControls';

import { useTradingReceiveAddressValues } from '../useTradingReceiveAddressValues';

type TradingReceiveAccountSuiteOptionProps = {
    deviceKey: DeviceKey | undefined;
    account: Account;
};

export const TradingReceiveAccountSuiteOption = ({
    deviceKey,
    account,
}: TradingReceiveAccountSuiteOptionProps) => {
    const { tradingReceiveAddress } = useTradingReceiveAddressValues();
    const modalControls = useReceiveAddressModalControls();

    const isDiscoveryRunning = useSelector(state => selectHasRunningDiscovery(state, deviceKey));

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, account.formattedBalance, account.symbol),
    );

    const isUtxoBasedNetwork = isUtxoBased(account);

    const { address } = getUnusedAddressFromAccount(account);

    if (!address) return null;

    const onOptionClick = () => {
        tradingReceiveAddress.onChangeAccount(account);
        modalControls.close();

        if (isUtxoBasedNetwork) {
            modalControls.open('utxoAddressModal');
        }
    };

    return (
        <TradingReceiveOptionRow
            data-testid={`@trading/receive-account-modal/option/suite/${account.accountType}/${account.symbol}/${account.index}`}
            isDisabled={isDiscoveryRunning}
            onClick={onOptionClick}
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
        </TradingReceiveOptionRow>
    );
};
