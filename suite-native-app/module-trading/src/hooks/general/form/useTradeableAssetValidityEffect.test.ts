import type { CryptoId } from 'invity-api';

import { type QueryClient } from '@suite-common/react-query';
import { getTradingInfoCatalogQueryOptions } from '@suite-common/trading';
import { act, waitFor } from '@suite-native/test-utils-store';
import { btcAsset, getInfoCatalog, usdcAsset } from '@suite-native/trading-fixtures';

import { useTradeableAssetValidityEffect } from './useTradeableAssetValidityEffect';
import {
    createTradingTestQueryClient,
    renderHookWithTradingProvider,
} from '../../../test-utils/tradingTestUtils';

describe('useTradeableAssetValidityEffect', () => {
    let setValue: jest.Mock;

    const renderEffect = (cryptoId: CryptoId | undefined, queryClient: QueryClient) =>
        renderHookWithTradingProvider(() => useTradeableAssetValidityEffect(setValue, cryptoId), {
            services: { queryClient },
        });

    beforeEach(() => {
        setValue = jest.fn();
    });

    it('should not clear asset when cryptoId is still present in coins', async () => {
        await renderEffect(btcAsset.cryptoId, createTradingTestQueryClient());

        expect(setValue).not.toHaveBeenCalled();
    });

    it('should clear asset when cryptoId is no longer present in coins', async () => {
        const queryClient = createTradingTestQueryClient();
        await renderEffect(usdcAsset.cryptoId, queryClient);
        expect(setValue).not.toHaveBeenCalled();

        await act(() => {
            const infoCatalog = getInfoCatalog();
            queryClient.setQueryData(getTradingInfoCatalogQueryOptions().queryKey, {
                ...infoCatalog,
                coins: { bitcoin: infoCatalog.coins.bitcoin! },
            });
        });

        await waitFor(() => expect(setValue).toHaveBeenCalledWith('asset', undefined));
    });

    it('should not clear asset while coins catalog is empty', async () => {
        await renderEffect(
            btcAsset.cryptoId,
            createTradingTestQueryClient({ infoCatalog: { ...getInfoCatalog(), coins: {} } }),
        );

        expect(setValue).not.toHaveBeenCalled();
    });
});
