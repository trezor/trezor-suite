import { createContext, useContext } from 'react';

import { type NetworkType } from '@suite-common/wallet-config';
import { type Account, type FeeInfo } from '@suite-common/wallet-types';
import { type TronAccountExtraData } from '@trezor/blockchain-link-types';
import { type FeeLevel } from '@trezor/connect';
import {
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { throwError } from '@trezor/utils';

export type FeesAccount = Pick<Account, 'symbol' | 'networkType' | 'misc'>;

export type FeesContextType = {
    networkSymbol: NetworkSymbol;
    networkType: NetworkType;
    selectedFee: FeeLevel['label'];
    selectedFeeLevel?: FeeLevel;
    composedLevels?: PrecomposedLevels | PrecomposedLevelsCardano | null;
    feeInfo: FeeInfo;
    changeFeeLevel: (level: FeeLevel['label']) => void;
    tronResources?: TronAccountExtraData;
    isComposing?: boolean;
};

export const FeesContext = createContext<FeesContextType | null>(null);

export const useFeesContext = () =>
    useContext(FeesContext) ?? throwError('useFeesContext must be used within a FeesContext');
