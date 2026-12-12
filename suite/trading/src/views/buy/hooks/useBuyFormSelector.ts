import { useSelector } from 'react-redux';

import { type TorRootState } from '@suite/tor';
import { type DiscoveryRootState } from '@suite-common/wallet-core';

import { type BuyFormReceiveSelectorState } from '../state/buyFormReceiveSelectors';

export type BuyFormSelectorHookState = BuyFormReceiveSelectorState &
    DiscoveryRootState &
    TorRootState;

export const useBuyFormSelector = <T>(selector: (state: BuyFormSelectorHookState) => T): T =>
    useSelector(selector);
