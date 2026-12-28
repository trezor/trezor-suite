import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkType } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

/** What the user has to know before they hand out an address. Each one is a line of plain words. */
export type ReceiveNotice =
    | { kind: 'onlyThisNetwork' }
    | { kind: 'alsoOnOtherNetworks'; networkSymbols: NetworkSymbol[] }
    | { kind: 'addressType'; accountType: Account['accountType']; path: Account['path'] }
    | { kind: 'trustlineMissing' }
    | { kind: 'activationMinimum'; amount: string };

// A new account on these networks does not exist until it is paid at least this much of the
// network's coin. A smaller first payment fails.
const ACTIVATION_MINIMUMS: Partial<Record<NetworkType, string>> = {
    stellar: '1',
    ripple: '1',
};

export type ReceivingAccount = Pick<Account, 'empty' | 'accountType' | 'path' | 'tokens'>;

type GetReceiveNoticesParams = {
    networkType: NetworkType;
    contractAddress: TokenAddress | undefined;
    /** The network account the address will come from. */
    account: ReceivingAccount;
    /** How many address types of this network the multi-chain account holds. */
    addressTypeCount: number;
    /** Other networks on which the wallet holds an asset of the same symbol. */
    otherNetworkSymbols: readonly NetworkSymbol[];
};

const hasToken = (account: ReceivingAccount, contractAddress: TokenAddress) =>
    account.tokens?.some(
        token => token.contract.toLowerCase() === contractAddress.toLowerCase(),
    ) === true;

/**
 * The lines shown before Suite's receive flow opens. The network always comes first: an asset
 * sent on another network is the mistake this step is there to prevent.
 */
export const getReceiveNotices = ({
    networkType,
    contractAddress,
    account,
    addressTypeCount,
    otherNetworkSymbols,
}: GetReceiveNoticesParams): ReceiveNotice[] => {
    const notices: ReceiveNotice[] = [{ kind: 'onlyThisNetwork' }];

    if (otherNetworkSymbols.length > 0) {
        notices.push({ kind: 'alsoOnOtherNetworks', networkSymbols: [...otherNetworkSymbols] });
    }

    if (networkType === 'bitcoin' && addressTypeCount > 1) {
        notices.push({
            kind: 'addressType',
            accountType: account.accountType,
            path: account.path,
        });
    }

    // A Stellar account can only hold an asset it has a trustline for, and it lists every asset
    // it has one for, even at a zero balance.
    if (
        networkType === 'stellar' &&
        contractAddress !== undefined &&
        !hasToken(account, contractAddress)
    ) {
        notices.push({ kind: 'trustlineMissing' });
    }

    const activationMinimum = ACTIVATION_MINIMUMS[networkType];

    if (account.empty && activationMinimum !== undefined) {
        notices.push({ kind: 'activationMinimum', amount: activationMinimum });
    }

    return notices;
};

/** An asset that cannot arrive yet must not get an address shown for it. */
export const isReceiveBlocked = (notices: readonly ReceiveNotice[]) =>
    notices.some(({ kind }) => kind === 'trustlineMissing');

export type AssetOnNetwork = {
    networkSymbol: NetworkSymbol;
    /** The symbol people know the asset by, such as USDC or ETH. */
    symbol: string;
};

type FindOtherNetworksParams = {
    holdings: readonly AssetOnNetwork[];
    asset: AssetOnNetwork;
};

/** The other networks on which the wallet holds an asset people call by the same symbol. */
export const findOtherNetworksHoldingAsset = ({
    holdings,
    asset,
}: FindOtherNetworksParams): NetworkSymbol[] => [
    ...new Set(
        holdings
            .filter(
                holding =>
                    holding.networkSymbol !== asset.networkSymbol &&
                    holding.symbol.toLowerCase() === asset.symbol.toLowerCase(),
            )
            .map(({ networkSymbol }) => networkSymbol),
    ),
];

type GetMissingNetworkSymbolsParams = {
    /** Networks that are enabled and that the device can derive, in Suite's order. */
    enabledNetworkSymbols: readonly NetworkSymbol[];
    /** Networks the multi-chain account already has a network account for. */
    accountNetworkSymbols: readonly NetworkSymbol[];
};

/** Networks the account could receive on once they are added to it. */
export const getMissingNetworkSymbols = ({
    enabledNetworkSymbols,
    accountNetworkSymbols,
}: GetMissingNetworkSymbolsParams): NetworkSymbol[] =>
    enabledNetworkSymbols.filter(networkSymbol => !accountNetworkSymbols.includes(networkSymbol));

/** Whether any of an option's names contains what the user typed. */
export const matchesReceiveSearch = (query: string, names: readonly (string | undefined)[]) => {
    const text = query.trim().toLowerCase();

    return text === '' || names.some(name => name?.toLowerCase().includes(text) === true);
};
