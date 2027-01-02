import { type AccountAssetSelection } from '@suite/account';
import {
    type TradingAssetSellOption,
    createAssetNativeTokenOption,
    useTradingAssets,
} from '@suite-common/trading';
import { toNetworkSymbolNonTestnet } from '@suite-common/wallet-config';

export type UseUpdateFormInputParams = {
    closeModal: () => void;
    onAssetSelect: (asset: TradingAssetSellOption) => void;
};

export function useUpdateFormInput({ closeModal, onAssetSelect }: UseUpdateFormInputParams) {
    const { resolveAssetTokenOption } = useTradingAssets();

    return ({ account, token }: AccountAssetSelection) => {
        const asset = token
            ? resolveAssetTokenOption(account.symbol, token)
            : createAssetNativeTokenOption(toNetworkSymbolNonTestnet(account.symbol));

        onAssetSelect({ ...asset, accountKey: account.key });
        closeModal();
    };
}
