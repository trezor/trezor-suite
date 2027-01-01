import { useSelector } from 'react-redux';

import { useExternalLink } from '@suite/external-links';
import { openModal } from '@suite/modal';
import {
    type TradingTxRootState,
    selectTradingTxAccountKey,
    selectTradingTxExplorerUrl,
} from '@suite-common/trading';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useDetailTxLink = (txId: string, accountKey: AccountKey | undefined) => {
    const { dispatch } = useServices(injectDispatch);
    const txAccount = useSelector((state: TradingTxRootState) =>
        selectAccountByKey(state, selectTradingTxAccountKey(state, txId, accountKey, undefined)),
    );
    const txExplorerUrl = useSelector((state: TradingTxRootState) =>
        selectTradingTxExplorerUrl(state, txId, accountKey),
    );
    const href = useExternalLink(txAccount ? undefined : txExplorerUrl);

    const openTransactionDetail = txAccount
        ? () =>
              dispatch(
                  openModal({
                      type: 'transaction-detail',
                      txid: txId,
                      descriptor: txAccount.descriptor,
                      symbol: txAccount.symbol,
                      deviceState: txAccount.deviceState,
                      flow: 'detail',
                  }),
              )
        : undefined;

    return { href, onClick: openTransactionDetail };
};
