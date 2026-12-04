import { useSelector } from 'react-redux';

import { type SuiteSettingsRootState, selectHasExperimentalFeature } from '@suite/settings';
import {
    type ExposedAddressSummary,
    type KeyExposureRootState,
    type KeyExposureSummary,
    selectExposedAddressSummariesByAccountKey,
    selectKeyExposureSummaryByAccountKey,
} from '@suite-common/key-exposure';
import { type Account } from '@suite-common/wallet-types';

type KeyExposureHookState = KeyExposureRootState & SuiteSettingsRootState;

const NO_EXPOSED_ADDRESS_SUMMARIES: ExposedAddressSummary[] = [];

// The sidebar renders this for every account, so the flag and network check run before the
// selector rather than after it.
const isKeyExposureTracked = (state: KeyExposureHookState, account: Account | undefined) =>
    account?.networkType === 'bitcoin' && selectHasExperimentalFeature('key-exposure')(state);

/** Funded exposure of the account, or null when the feature is off or nothing can be said. */
export const useAccountKeyExposure = (account: Account | undefined): KeyExposureSummary | null =>
    useSelector((state: KeyExposureHookState) => {
        if (!account || !isKeyExposureTracked(state, account)) return null;

        const summary = selectKeyExposureSummaryByAccountKey(state, account.key);

        return summary?.isAnalysisAvailable && summary.exposedUtxoCount > 0 ? summary : null;
    });

/** Exposed addresses that still hold coins; empty when the feature is off. */
export const useExposedAddressSummaries = (account: Account | undefined): ExposedAddressSummary[] =>
    useSelector((state: KeyExposureHookState) =>
        account && isKeyExposureTracked(state, account)
            ? selectExposedAddressSummariesByAccountKey(state, account.key)
            : NO_EXPOSED_ADDRESS_SUMMARIES,
    );
