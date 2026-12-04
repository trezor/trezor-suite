import { useSelector } from 'react-redux';

import { type SuiteSettingsRootState } from '@suite/settings';
import { type DiscoveryRootState } from '@suite-common/wallet-core';

import { type BuyFormSelectorState } from '../state/buyFormSelectors';

export type BuyFormValueState = BuyFormSelectorState & SuiteSettingsRootState & DiscoveryRootState;

export const useBuyFormValue = <T>(selector: (state: BuyFormValueState) => T): T =>
    useSelector(selector);
