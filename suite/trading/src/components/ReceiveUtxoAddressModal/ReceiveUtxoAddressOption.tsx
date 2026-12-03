import { useSelector } from 'react-redux';

import { Address } from '@suite/address';
import { AssetItemBalance } from '@suite/assets';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectFiatFromCryptoValue,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { BASE_CURRENCY_ZERO, asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { type Address as BlockchainLinkAddress } from '@trezor/blockchain-link-types';
import { CardList, Column, Row, Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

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

    const fiatAmount = useSelector((state: FiatRatesRootState & WalletSettingsRootState) =>
        selectFiatFromCryptoValue(state, balanceInUnits, account.symbol),
    );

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
                    <AssetItemBalance
                        networkSymbol={account.symbol}
                        balance={{
                            cryptoAmount: balanceInUnits.toFixed(),
                            fiatAmount: fiatAmount ?? BASE_CURRENCY_ZERO,
                        }}
                    />
                )}
            </Row>
        </CardList.Item>
    );
};
