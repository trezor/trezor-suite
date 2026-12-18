import { type UnknownAction } from '@reduxjs/toolkit';
import { act } from '@testing-library/react';

import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { blockchainActions } from '@suite-common/wallet-core';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useGapLimitForm } from './useGapLimitForm';
import { type MockSuiteState } from '../../../mocks/mockInitialAppState';

const SYMBOL = asNetworkSymbol('btc');

const renderGapLimitForm = (savedGapLimit?: number) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            wallet: {
                blockchain: {
                    [SYMBOL]: { backends: { gapLimit: savedGapLimit } },
                },
            },
        },
    });
    const { result } = renderHookWithStoreProvider(() => useGapLimitForm(SYMBOL), { services });

    const { getActions } = services.store;

    return { getActions, result };
};

const gapLimitActions = (actions: UnknownAction[]) =>
    actions.filter(action => action.type === blockchainActions.setBackendGapLimit.type);

describe('useGapLimitForm', () => {
    it('persists a valid gap limit', () => {
        const { getActions, result } = renderGapLimitForm();

        act(() => result.current.setValue('30'));
        act(() => result.current.save());

        expect(gapLimitActions(getActions())).toEqual([
            blockchainActions.setBackendGapLimit({ symbol: SYMBOL, gapLimit: 30 }),
        ]);
    });

    it('does not persist a gap limit below the minimum despite the button click', () => {
        const { getActions, result } = renderGapLimitForm();

        act(() => result.current.setValue('5'));

        expect(result.current.error?.id).toBe('TR_GAP_LIMIT_ERROR_TOO_LOW');

        act(() => result.current.save());

        expect(gapLimitActions(getActions())).toEqual([]);
    });

    it('does not persist an empty or non-positive gap limit', () => {
        const { getActions, result } = renderGapLimitForm();

        act(() => result.current.setValue(''));
        act(() => result.current.save());

        act(() => result.current.setValue('0'));
        act(() => result.current.save());

        expect(gapLimitActions(getActions())).toEqual([]);
    });
});
