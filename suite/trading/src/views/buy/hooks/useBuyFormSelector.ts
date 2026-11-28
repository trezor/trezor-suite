import { useSelector } from 'react-redux';

import { type SuiteSettingsRootState } from '@suite/settings';
import { type DiscoveryRootState } from '@suite-common/wallet-core';

import { type BuyFormSelectorState } from '../state/buyFormSelectors';

export type BuyFormSelectorHookState = BuyFormSelectorState &
    SuiteSettingsRootState &
    DiscoveryRootState;

export const useBuyFormSelector = <T>(selector: (state: BuyFormSelectorHookState) => T): T =>
    useSelector(selector);
