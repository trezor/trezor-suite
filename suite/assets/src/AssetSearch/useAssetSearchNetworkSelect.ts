import { useMemo } from 'react';

import { type NetworkSymbol } from '@trezor/network-module-types';
import { useNetworkIconOptions } from '@trezor/product-components';

export type AssetSearchSelectConfig = {
    networks?: readonly NetworkSymbol[];
    isToken?: boolean;
    selectedNetwork: NetworkSymbol | undefined;
    onChange: (network?: NetworkSymbol) => void;
    allNetworksLabel?: string;
};

export const useAssetSearchNetworkSelect = (config: AssetSearchSelectConfig) => {
    const { networks, isToken, allNetworksLabel, selectedNetwork } = config;
    const icons = useNetworkIconOptions({ networks, iconSize: 20, isToken });

    const allOptions = useMemo(() => {
        const networkOptions = icons.map(({ symbol, name, icon }) => ({
            label: name,
            value: symbol,
            icon,
        }));

        return allNetworksLabel !== undefined
            ? [{ label: allNetworksLabel, value: undefined, icon: undefined }, ...networkOptions]
            : networkOptions;
    }, [icons, allNetworksLabel]);

    const selectedOption = useMemo(
        () => allOptions.find(option => option.value === selectedNetwork),
        [allOptions, selectedNetwork],
    );

    // The currently selected option is already shown in the select value, so it is
    // filtered out of the menu to avoid showing it twice.
    const options = useMemo(
        () => allOptions.filter(option => option.value !== selectedNetwork),
        [allOptions, selectedNetwork],
    );

    return { options, selectedOption };
};
