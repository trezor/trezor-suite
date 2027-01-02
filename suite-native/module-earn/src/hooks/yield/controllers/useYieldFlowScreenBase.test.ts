import { toTokenAddress } from '@suite-common/tokens';
import { getYieldVaultContractAddress } from '@suite-common/wallet-core';
import { mockResolvedYieldFlowData, mockYieldSessionState } from '@suite-common/wallet-core/mocks';
import { type AccountKey } from '@suite-common/wallet-types';
import { useMessageSystemYield, useYieldFlowData } from '@suite-native/earn';
import { type YieldFlowParams } from '@suite-native/navigation';
import { renderHookWithStoreProvider } from '@suite-native/test-utils-store';

import { useYieldFlowScreenBase } from './useYieldFlowScreenBase';
import { useYieldSession } from '../useYieldSession';

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useIsFocused: () => true,
}));
jest.mock('@suite-native/earn', () => ({
    ...jest.requireActual('@suite-native/earn'),
    useMessageSystemYield: jest.fn(),
    useYieldFlowData: jest.fn(),
}));
jest.mock('../useShowYieldTransactionFailureAlert');
jest.mock('../useYieldSession');

const useYieldFlowDataMock = jest.mocked(useYieldFlowData);
const useMessageSystemYieldMock = jest.mocked(useMessageSystemYield);
const useYieldSessionMock = jest.mocked(useYieldSession);

const routeParams: YieldFlowParams = {
    accountKey: 'account-key' as AccountKey,
    tokenContract: toTokenAddress('0xtoken'),
};

const yieldFlowData = mockResolvedYieldFlowData();
const vaultContractAddress = getYieldVaultContractAddress(yieldFlowData.vault);

const session = mockYieldSessionState({ error: 'TR_EARN_YIELD_ERROR_GENERIC' });

describe('useYieldFlowScreenBase', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        useYieldFlowDataMock.mockReturnValue(yieldFlowData);
        useMessageSystemYieldMock.mockReturnValue({
            isDisabled: false,
            content: undefined,
            variant: undefined,
        });
        useYieldSessionMock.mockReturnValue(session);
    });

    it('keeps withdrawals available when the vault pauses deposits', async () => {
        useYieldFlowDataMock.mockReturnValue(
            mockResolvedYieldFlowData({
                vault: { ...yieldFlowData.vault, status: { enter: false, exit: true } },
            }),
        );

        const { result } = await renderHookWithStoreProvider(() => ({
            deposit: useYieldFlowScreenBase({ flowType: 'deposit', routeParams }),
            withdraw: useYieldFlowScreenBase({ flowType: 'withdraw', routeParams }),
        }));

        expect(result.current.deposit.messageSystem).toMatchObject({
            isDisabled: true,
            variant: 'info',
        });
        expect(result.current.withdraw.messageSystem.isDisabled).toBe(false);
    });

    it.each(['deposit', 'withdraw'] as const)(
        'uses the %s flow for the session and message-system key',
        async flowType => {
            await renderHookWithStoreProvider(() =>
                useYieldFlowScreenBase({ flowType, routeParams }),
            );

            expect(useYieldSessionMock).toHaveBeenCalledWith(expect.objectContaining({ flowType }));
            expect(useMessageSystemYieldMock).toHaveBeenCalledWith(flowType, {
                vaultContractAddress,
            });
        },
    );
});
