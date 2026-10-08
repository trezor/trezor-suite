import {
    type RankedTokenStructure,
    buildNetworkRepresentativeAssets,
} from '@suite-common/token-definitions';
import { type Network, getMainnets } from '@suite-common/wallet-config';
import { weakMapMemoize } from '@trezor/redux-utils';

import { useRankedTokenDefinitions } from './useRankedTokenDefinitions';

// Search changes the visible networks, but only a new catalogue changes their icons.
const selectRepresentativeAssets = weakMapMemoize((definitions: RankedTokenStructure) =>
    buildNetworkRepresentativeAssets({
        networks: getMainnets({ debug: true, useExperimentalNetworks: true }),
        definitions,
    }),
);

const hiddenAssets: ReturnType<typeof buildNetworkRepresentativeAssets> = new Map();
const noDefinitions: RankedTokenStructure = [];

/**
 * The ranked catalogue supplies optional preview icons and says nothing about wallet holdings.
 * Fetch failures are silent because each mainnet can show its native icon on its own.
 */
export const useNetworkRepresentativeAssets = (networks: readonly Network[], isVisible = true) => {
    const { data, isEnabled } = useRankedTokenDefinitions({
        isFetchEnabled:
            isVisible &&
            networks.some(network => !network.testnet && network.features.includes('tokens')),
        isSilent: true,
    });

    return isVisible
        ? selectRepresentativeAssets(isEnabled && data ? data : noDefinitions)
        : hiddenAssets;
};
