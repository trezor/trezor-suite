import { type RefObject, memo, useMemo } from 'react';

import { type TranslationKey, useTranslation } from '@suite/intl';
import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectEnabledNetworks } from '@suite-common/wallet-core';
import { type GlobalSendReceiveType } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { SearchAsset } from '@trezor/product-components';

import { useListScrollReset } from '#src/components/suite/asset-picker/hooks/useListScrollReset';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectProtocolSendFormNetworkSymbol } from '#src/selectors/suite/protocolSelectors';

import { useNetworkFilter } from './hooks/useNetworkFilter';
import { useSearchFilter } from './hooks/useSearchFilter';

export type AssetSearchWithNetworkFilterProps = {
    deviceKey: DeviceKey | undefined;
    placeholder: TranslationKey;
    listRef: RefObject<HTMLDivElement | null>;
    modal?: NonNullable<GlobalSendReceiveType>;
    networks?: readonly NetworkSymbol[];
    onNetworkFilterChange?: (networkSymbol: NetworkSymbol | undefined) => void;
    onNetworkFilterOpen?: () => void;
    shouldResetSearchOnNetworkChange?: boolean;
};

export const AssetSearchWithNetworkFilter = memo(function AssetSearchWithNetworkFilterInner({
    deviceKey,
    placeholder,
    listRef,
    modal,
    networks: providedNetworks,
    onNetworkFilterChange,
    onNetworkFilterOpen,
    shouldResetSearchOnNetworkChange = true,
}: AssetSearchWithNetworkFilterProps) {
    const isBitcoinOnlyFirmware = useSelector(state =>
        selectHasBitcoinOnlyFirmware(state, deviceKey),
    );

    const [search, setSearch] = useSearchFilter();
    const [networkFilter, setNetworkFilter] = useNetworkFilter({
        modal,
        listRef,
        resetSearch: () => setSearch(''),
        availableNetworks: providedNetworks,
        shouldResetSearchOnNetworkChange,
    });
    const enabledNetworks = useSelector(selectEnabledNetworks);

    const protocolSymbol = useSelector(selectProtocolSendFormNetworkSymbol);

    // Keep the protocol array stable for selectNetworkOptions and the option/icon memoization.
    // useNetworkSelect depends on individual fields, so recreating selectConfig does not
    // invalidate those caches by itself.
    const networks = useMemo(
        () => (protocolSymbol ? [protocolSymbol] : (providedNetworks ?? enabledNetworks)),
        [protocolSymbol, providedNetworks, enabledNetworks],
    );

    const { translationString } = useTranslation();

    useListScrollReset(listRef, search);

    const selectConfig = isBitcoinOnlyFirmware
        ? undefined
        : {
              networks,
              selectedNetwork: networkFilter,
              onChange: (networkSymbol: NetworkSymbol | undefined) => {
                  setNetworkFilter(networkSymbol);
                  onNetworkFilterChange?.(networkSymbol);
              },
              includeAllOption: !protocolSymbol,
              allLabel: translationString('TR_ALL_NETWORKS'),
          };

    return (
        <SearchAsset
            searchPlaceholder={translationString(placeholder)}
            search={search}
            setSearch={setSearch}
            selectConfig={selectConfig}
            onMenuOpen={onNetworkFilterOpen}
        />
    );
});
