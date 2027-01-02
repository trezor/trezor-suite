import { useSelector } from 'react-redux';

import {
    getCryptoId,
    selectSellFormNetworkSymbolAndContractAddress,
    useTradingSellSupportedCryptoIds,
} from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { AccountAssetSelect } from '../../../components/AccountAssetSelect/AccountAssetSelect';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellAssetField = () => {
    const { networkSymbol, contractAddress } = useSelector(
        selectSellFormNetworkSymbolAndContractAddress,
    );
    const supportedCryptoIds = useTradingSellSupportedCryptoIds();
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { changeAsset } = useSellFormActions();

    return (
        <AccountAssetSelect
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            onSelect={({ account, token }) =>
                changeAsset({
                    accountKey: account.key,
                    cryptoId: getCryptoId(account.symbol, token?.contract),
                })
            }
            supportedCryptoIds={supportedCryptoIds}
            label="TR_TRADING_YOU_SELL"
            placeholder="TR_SELECT_TOKEN"
            isLoading={isDiscoveryRunning}
        />
    );
};
