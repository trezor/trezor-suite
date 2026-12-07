import { getNetworkOptional } from '@suite-common/wallet-config';
import {
    selectBitcoinAmountUnit,
    setBitcoinAmountUnits,
    toggleBitcoinAmountUnitsThunk,
} from '@suite-common/wallet-core';
import { PROTO } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

export const useBitcoinAmountUnit = (symbol?: NetworkSymbol) => {
    const bitcoinAmountUnit = useSelector(selectBitcoinAmountUnit);
    const { dispatch } = useServices(injectDispatch);

    const toggleBitcoinAmountUnitsAction = () => {
        dispatch(toggleBitcoinAmountUnitsThunk());
    };

    const setBitcoinAmountUnitsAction = (unit: PROTO.AmountUnit) => {
        dispatch(setBitcoinAmountUnits(unit));
    };

    const areSatsDisplayed = bitcoinAmountUnit === PROTO.AmountUnit.SATOSHI;
    const isBtcSatsAmountUnit = areSatsDisplayed && symbol === 'btc';

    const areUnitsSupportedByNetwork = getNetworkOptional(symbol)?.features.includes('amount-unit');

    return {
        bitcoinAmountUnit,
        areSatsDisplayed,
        isBtcSatsAmountUnit,
        shouldSendInSats: areSatsDisplayed && areUnitsSupportedByNetwork,
        toggleBitcoinAmountUnits: toggleBitcoinAmountUnitsAction,
        setBitcoinAmountUnits: setBitcoinAmountUnitsAction,
        areUnitsSupportedByNetwork,
    };
};
