import { useSelector } from 'react-redux';

import { AssetSymbol } from '@suite/assets';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { type NetworkSymbol, getDisplaySymbol, getNetwork } from '@suite-common/wallet-config';
import { type WalletSettingsRootState, selectIsAmountInSats } from '@suite-common/wallet-core';
import { Text } from '@trezor/components';

type CryptoBalanceProps = {
    value: string;
    networkSymbol: NetworkSymbol;
};

export const CryptoBalance = ({ value, networkSymbol }: CryptoBalanceProps) => {
    const isSatoshis = useSelector((state: WalletSettingsRootState) =>
        selectIsAmountInSats(state, networkSymbol),
    );
    const { CryptoAmountFormatter } = useFormatters();

    const satoshisSymbol = getNetwork(networkSymbol).testnet
        ? `sat ${getDisplaySymbol(networkSymbol)}`
        : 'sat';

    return (
        <HiddenPlaceholder>
            <Text isTabular>
                <CryptoAmountFormatter
                    value={value}
                    symbol={networkSymbol}
                    smallestUnitsOverride={isSatoshis}
                    withSymbol={false}
                    isEllipsisAppended={false}
                    formatStyle="compact-balance"
                />
            </Text>{' '}
            {isSatoshis ? satoshisSymbol : <AssetSymbol networkSymbol={networkSymbol} />}
        </HiddenPlaceholder>
    );
};
