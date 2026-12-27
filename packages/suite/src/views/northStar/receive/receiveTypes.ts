import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';

/** What the user picked to receive: an asset the account can take now, or a network to add. */
export type ReceiveChoice =
    | { kind: 'asset'; networkSymbol: NetworkSymbol; contractAddress: TokenAddress | undefined }
    | { kind: 'network'; networkSymbol: NetworkSymbol };

type GetRequestedChoiceParams = {
    request: { networkSymbol?: NetworkSymbol; contractAddress?: TokenAddress };
    /** Networks the account can hand out an address on right now. */
    receivingNetworkSymbols: readonly NetworkSymbol[];
};

/**
 * What a request that already names its network stands for: an asset when the account is on that
 * network, and otherwise the network to add first.
 */
export const getRequestedChoice = ({
    request: { networkSymbol, contractAddress },
    receivingNetworkSymbols,
}: GetRequestedChoiceParams): ReceiveChoice | null => {
    if (networkSymbol === undefined) {
        return null;
    }

    return receivingNetworkSymbols.includes(networkSymbol)
        ? { kind: 'asset', networkSymbol, contractAddress }
        : { kind: 'network', networkSymbol };
};
