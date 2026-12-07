import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type ChangeNftCollectionVisibility } from '@suite/nfts';
import { type AssetTableFrom } from '@suite-common/analytics';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

/** Hides an NFT collection or shows it again; the setting is the network's, shared by its accounts. */
export const useChangeNftCollectionVisibility = (
    from: AssetTableFrom,
): ChangeNftCollectionVisibility => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    return ({ symbol, contractAddress, isShown }) => {
        analytics.report({
            type: events.dashboardNftsEvent.name,
            payload: {
                action: isShown ? 'show-collection' : 'hide-collection',
                from,
                networkSymbol: symbol,
            },
        });
        dispatch(
            tokenDefinitionsActions.setTokenStatus({
                symbol,
                contractAddress,
                status: isShown ? TokenManagementAction.SHOW : TokenManagementAction.HIDE,
                type: DefinitionType.NFT,
            }),
        );
    };
};
