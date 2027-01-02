import { act, renderHook } from '@testing-library/react';

import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useEarnAccountChoice } from './useEarnAccountChoice';

const eth = asNetworkSymbol('eth');

const firstAccount = mockWalletAccount({ symbol: eth, descriptor: asAccountDescriptor('first') });
const secondAccount = mockWalletAccount({
    symbol: eth,
    descriptor: asAccountDescriptor('second'),
    index: 1,
});

const renderAccountChoice = (accounts: Parameters<typeof useEarnAccountChoice>[0]['accounts']) => {
    const callbacks = { onOpen: jest.fn(), onChoiceStart: jest.fn(), onChoiceCancel: jest.fn() };
    const { result } = renderHook(() => useEarnAccountChoice({ accounts, ...callbacks }));

    return { result, ...callbacks };
};

describe('useEarnAccountChoice', () => {
    it('opens the only account right away', () => {
        const { result, onOpen, onChoiceStart } = renderAccountChoice([firstAccount]);

        act(() => result.current.enter());

        expect(onOpen).toHaveBeenCalledWith(firstAccount, 'opportunity');
        expect(onChoiceStart).not.toHaveBeenCalled();
        expect(result.current.isChoosing).toBe(false);
    });

    it('lets the user choose among several accounts', () => {
        const { result, onOpen, onChoiceStart } = renderAccountChoice([
            firstAccount,
            secondAccount,
        ]);

        act(() => result.current.enter());

        expect(result.current.isChoosing).toBe(true);
        expect(onChoiceStart).toHaveBeenCalledTimes(1);
        expect(onOpen).not.toHaveBeenCalled();

        act(() => result.current.choose(secondAccount));

        expect(onOpen).toHaveBeenCalledWith(secondAccount, 'account-choice');
        expect(result.current.isChoosing).toBe(false);
    });

    it('reports a cancelled choice and opens nothing', () => {
        const { result, onOpen, onChoiceCancel } = renderAccountChoice([
            firstAccount,
            secondAccount,
        ]);

        act(() => result.current.enter());
        act(() => result.current.cancel());

        expect(onChoiceCancel).toHaveBeenCalledTimes(1);
        expect(onOpen).not.toHaveBeenCalled();
        expect(result.current.isChoosing).toBe(false);
    });
});
