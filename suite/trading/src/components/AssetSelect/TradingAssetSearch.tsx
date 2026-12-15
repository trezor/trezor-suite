import { AssetSearch } from '@suite/assets';
import { useTranslation } from '@suite/intl';
import { Box } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type TradingAssetSearchProps = {
    search: string;
    setSearch: (search: string) => void;
    networks: readonly NetworkSymbol[];
    selectedNetwork: NetworkSymbol | undefined;
    onNetworkChange: (network: NetworkSymbol | undefined) => void;
};

export const TradingAssetSearch = ({
    search,
    setSearch,
    networks,
    selectedNetwork,
    onNetworkChange,
}: TradingAssetSearchProps) => {
    const { translationString } = useTranslation();

    return (
        <Box padding={{ horizontal: 16 }}>
            <AssetSearch
                searchPlaceholder={translationString('TR_ASSET_PICKER_SEARCH_PLACEHOLDER')}
                search={search}
                setSearch={setSearch}
                selectConfig={{
                    networks,
                    selectedNetwork,
                    onChange: onNetworkChange,
                    allNetworksLabel: translationString('TR_ALL_NETWORKS'),
                }}
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
            />
        </Box>
    );
};
