import { useSelector } from 'react-redux';

import { type DiscoveryRootState } from '@suite-common/wallet-core';

import { type BuyFormReceiveSelectorState } from '../state/buyFormReceiveSelectors';

export type BuyFormSelectorHookState = BuyFormReceiveSelectorState & DiscoveryRootState;

export const useBuyFormSelector = <T>(selector: (state: BuyFormSelectorHookState) => T): T =>
    useSelector(selector);
