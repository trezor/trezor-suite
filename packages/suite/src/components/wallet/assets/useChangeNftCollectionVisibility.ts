import { type ChangeNftCollectionVisibility } from '@suite/nfts';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

/** Hides an NFT collection or shows it again; the setting is the network's, shared by its accounts. */
export const useChangeNftCollectionVisibility = (): ChangeNftCollectionVisibility => {
    const { dispatch } = useServices(injectDispatch);

    return ({ symbol, contractAddress, isShown }) => {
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
