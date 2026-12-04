import { selectHasExperimentalFeature } from '@suite/settings';
import { type ExposedAddresses } from '@suite-common/key-exposure';
import { type AccountKey } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import {
    selectExposedAddressAmountsByAccountKey,
    selectExposedAddressesByAccountKey,
} from '#src/selectors/wallet/keyExposureSelectors';

const NO_EXPOSED_ADDRESSES: ExposedAddresses = {};

/**
 * Key exposure of an account's addresses, or nothing while the experimental feature is off.
 *
 * Gating here rather than at each surface keeps the badge, the sorting and the banner consistent:
 * an ungated consumer would reorder the coin list by a property the UI does not show.
 */
export const useExposedAddresses = (accountKey: AccountKey): ExposedAddresses => {
    const isKeyExposureEnabled = useSelector(
        selectHasExperimentalFeature('quantum-aware-coin-selection'),
    );
    const exposedAddresses = useSelector(state =>
        selectExposedAddressesByAccountKey(state, accountKey),
    );

    return isKeyExposureEnabled ? exposedAddresses : NO_EXPOSED_ADDRESSES;
};

/**
 * Per-address exposed totals for quantum-aware coin selection, or nothing while the experimental
 * feature is off. An absent map leaves the composer's ordering exactly as it was.
 */
export const useExposedAddressAmounts = (
    accountKey: AccountKey,
): Record<string, string> | undefined => {
    const isQuantumAwareCoinSelectionEnabled = useSelector(
        selectHasExperimentalFeature('quantum-aware-coin-selection'),
    );
    const exposedAddressAmounts = useSelector(state =>
        selectExposedAddressAmountsByAccountKey(state, accountKey),
    );

    return isQuantumAwareCoinSelectionEnabled ? exposedAddressAmounts : undefined;
};
