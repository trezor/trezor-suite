import { useSelector } from 'react-redux';

import { type SuiteSettingsRootState, selectHasExperimentalFeature } from '@suite/settings';
import {
    type ExposedAddresses,
    type KeyExposureRootState,
    selectExposedAddressAmountsByAccountKey,
    selectExposedAddressesByAccountKey,
} from '@suite-common/key-exposure';
import { type Account } from '@suite-common/wallet-types';

type CoinSelectionExposureState = KeyExposureRootState & SuiteSettingsRootState;

const NO_EXPOSED_ADDRESSES: ExposedAddresses = {};

const isQuantumAwareCoinSelectionOn = (state: CoinSelectionExposureState, account: Account) =>
    account.networkType === 'bitcoin' &&
    selectHasExperimentalFeature('quantum-aware-coin-selection')(state);

/** What the coin list sorts by; empty while quantum-aware coin selection is off. */
export const useCoinSelectionExposedAddresses = (account: Account): ExposedAddresses =>
    useSelector((state: CoinSelectionExposureState) =>
        isQuantumAwareCoinSelectionOn(state, account)
            ? selectExposedAddressesByAccountKey(state, account.key)
            : NO_EXPOSED_ADDRESSES,
    );

/**
 * Per-address exposed totals for the composer. Undefined while the feature is off, which leaves
 * its ordering exactly as it was.
 */
export const useExposedAddressAmounts = (account: Account): Record<string, string> | undefined =>
    useSelector((state: CoinSelectionExposureState) =>
        isQuantumAwareCoinSelectionOn(state, account)
            ? selectExposedAddressAmountsByAccountKey(state, account.key)
            : undefined,
    );
