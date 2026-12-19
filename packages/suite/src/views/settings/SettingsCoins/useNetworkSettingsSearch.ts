import { useCallback, useRef, useState } from 'react';

import { injectDesktopAnalytics } from '@suite/analytics';
import { useTranslation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { type Network, filterNetworksByName } from '@suite-common/wallet-config';
import { isEvmAccountNetwork } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';

type NetworkSettingsSearchOrigin = 'network-settings' | 'add-account';

type UseNetworkSettingsSearchOptions = {
    origin?: NetworkSettingsSearchOrigin;
};

export const useNetworkSettingsSearch = (
    allNetworks: Network[],
    { origin = 'network-settings' }: UseNetworkSettingsSearchOptions = {},
) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const [searchQuery, setSearchQuery] = useState('');
    const hasReportedSearchUsed = useRef(false);

    const { translationString } = useTranslation();
    const hasActiveSearch = searchQuery.trim().length > 0;
    const matchesEvmAccount =
        hasActiveSearch &&
        translationString('TR_EVM_ACCOUNT_NAME')
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase());

    const filterNetworks = useCallback(
        (networks: Network[]) => {
            const matches = filterNetworksByName(networks, searchQuery);
            if (!matchesEvmAccount) return matches;

            const matchedNetworks = new Set(matches);

            return networks.filter(
                network => isEvmAccountNetwork(network.symbol) || matchedNetworks.has(network),
            );
        },
        [searchQuery, matchesEvmAccount],
    );

    const hasNoSearchResults = hasActiveSearch && filterNetworks(allNetworks).length === 0;

    const handleSearchChange = useCallback(
        (value: string) => {
            setSearchQuery(value);

            if (value.length === 0) {
                hasReportedSearchUsed.current = false;

                return;
            }

            if (value.length === 1 && !hasReportedSearchUsed.current) {
                hasReportedSearchUsed.current = true;
                analytics.report({
                    type: events.settingsNetworkSearchUsedEvent.name,
                    payload: {
                        platform: 'desktop',
                        origin,
                    },
                });
            }
        },
        [analytics, origin],
    );

    const handleSearchClear = useCallback(() => {
        setSearchQuery('');
        hasReportedSearchUsed.current = false;
    }, []);

    return {
        searchQuery,
        hasActiveSearch,
        hasNoSearchResults,
        filterNetworks,
        handleSearchChange,
        handleSearchClear,
    };
};
