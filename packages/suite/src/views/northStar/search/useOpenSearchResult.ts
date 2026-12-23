import { gotoThunk } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { type SearchActionKind, type SearchResult } from './globalSearchTypes';
import { useNorthStarNavigation } from '../navigation/useNorthStarNavigation';
import { northStarActions } from '../state/northStarSlice';

type OpenableSearchResult = Exclude<SearchResult, { kind: 'recent' }>;

/** Where a result leads: a page, or one of Suite's flows. */
export const useOpenSearchResult = () => {
    const { dispatch } = useServices(injectDispatch);
    const { openAccount, openAccountAsset, openAsset } = useNorthStarNavigation();

    const runAction = (action: SearchActionKind) => {
        switch (action) {
            case 'receive':
                return dispatch(northStarActions.requestFlow({ kind: 'receive' }));
            case 'new-account':
                return dispatch(northStarActions.setIsNewAccountDialogOpen(true));
            default:
                return exhaustive(action);
        }
    };

    return (result: OpenableSearchResult) => {
        switch (result.kind) {
            case 'asset': {
                const { networkSymbol, contractAddress, holders } = result.asset;
                // An asset in one account opens there; held in several, it opens across them.
                const holder = result.holder ?? (holders.length === 1 ? holders[0] : undefined);

                return holder === undefined
                    ? openAsset({ networkSymbol, contractAddress })
                    : openAccountAsset({
                          multichainAccountId: holder.multichainAccountId,
                          networkSymbol,
                          contractAddress,
                      });
            }
            case 'account':
                return openAccount(result.multichainAccountId);
            case 'page':
                return dispatch(gotoThunk({ routeName: result.routeName }));
            case 'action':
                return runAction(result.action);
            default:
                return exhaustive(result);
        }
    };
};
