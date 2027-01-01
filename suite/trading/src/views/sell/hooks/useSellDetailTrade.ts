import { useSelector } from 'react-redux';

import {
    getStatusUrl,
    selectTradingSellActiveTrade,
    useTradingSellCatalogQuery,
} from '@suite-common/trading';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';

import { mapProviderToProviderLabel } from '../../../components/ProviderLabel/providerLabelMapper';

export const useSellDetailTrade = () => {
    const trade = useSelector(selectTradingSellActiveTrade);
    const sendAccount = useSelector(
        (state: AccountsRootState) => selectAccountByKey(state, trade?.sendAccountKey) ?? undefined,
    );
    const exchange = trade?.data.exchange;
    const { data: provider } = useTradingSellCatalogQuery({
        enabled: !!exchange,
        select: ({ providerInfos }) => (exchange ? providerInfos[exchange] : undefined),
    });
    const { name, logoUrl } = mapProviderToProviderLabel(provider, undefined);

    return {
        trade,
        tradeStatus: trade?.data.status ?? 'PENDING',
        sendAccount,
        txId: sendAccount ? trade?.data.txid : undefined,
        provider,
        providerName: name ?? '',
        providerLogoUrl: logoUrl,
        statusUrl: getStatusUrl(provider, trade?.data),
    };
};
