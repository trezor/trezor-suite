import TrezorConnect, {
    type CoinInfo,
    type DerivationPath,
    type MethodPermission,
    type PermissionRequest,
    asCoinSymbol,
} from '@trezor/connect';
import { type connectPublicCallableMethods } from '@trezor/connect-common/src/callableMethods';
import { TypedError } from '@trezor/connect-common/src/constants/errors';
import { type GetCoinInfo } from '@trezor/connect-common/src/types/api/account/getCoinInfo';
import { validatePath } from '@trezor/connect-common/src/utils/pathUtils';
import { fromHardenedPathPart } from '@trezor/crypto-utils';
import { throwError } from '@trezor/utils';

// Helpers of the flows describing the calls of hosts. The coins of a call are resolved by Connect,
// the same way its methods resolve them, and the titles are worded as Connect worded them in its
// method info.

/** Describes a host call: its title and its permissions. */
export type MethodInfo = {
    requiredPermissions: PermissionRequest[];
    info: string;
};

/** Calls running under Suite's own firmware update, discovery or coinjoin authorization. */
export const SUITE_ONLY_METHODS = [
    'firmwareUpdate',
    'discoverAccounts',
    'authorizeCoinjoin',
    'cancelCoinjoinAuthorization',
] as const;

export type HostMethod = Exclude<
    (typeof connectPublicCallableMethods)[number],
    (typeof SUITE_ONLY_METHODS)[number]
>;

// An unknown coin leaves the call coin-less, as it leaves the Connect method, but any other failure,
// like an invalid path, rejects the call before it asks for permissions, as the method rejects it.
const getCoinInfo = async (params: GetCoinInfo) => {
    const response = await TrezorConnect.getCoinInfo(params);
    if (response.success) return response.payload;
    if (response.error.code === 'Method_UnknownCoin') return undefined;

    throw response.error;
};

// Like the methods taking any known coin, which Connect rejects as unknown otherwise.
export const getCoinInfoOrThrow = async (params: GetCoinInfo) =>
    (await getCoinInfo(params)) ?? throwError(TypedError('Method_UnknownCoin'));

// Like the bitcoin methods, a bitcoin `coin` takes precedence over the network of the path.
export const getBitcoinCoinInfo = async (request: { coin?: string; path?: DerivationPath }) => {
    const { coin, path } = request;
    const coinInfo = coin ? await getCoinInfo({ coin }) : undefined;
    if (coinInfo?.type === 'bitcoin') return coinInfo;

    const pathCoinInfo = path ? await getCoinInfo({ path, networkType: 'bitcoin' }) : undefined;

    return pathCoinInfo?.type === 'bitcoin' ? pathCoinInfo : undefined;
};

export const getEthereumCoinInfo = (request: { path: DerivationPath }) =>
    getCoinInfo({ path: request.path, networkType: 'ethereum' });

// The requests of a call, given as a bundle or by the params themselves.
export const getRequests = <T>(params: { bundle: T[] } | (T & { bundle?: undefined })): T[] =>
    params.bundle ? params.bundle : [params];

// One permission per coin of the call; the requests of no coin share a single coin-less one.
export const getCoinPermissions = (
    permission: MethodPermission,
    coinInfos: (CoinInfo | undefined)[],
): PermissionRequest[] => {
    const coins = new Set(
        coinInfos.map(coinInfo => coinInfo && asCoinSymbol(coinInfo.shortcut.toLowerCase())),
    );

    return [...coins].map(coin => (coin ? { permission, coin } : { permission }));
};

export const describeCall = (
    info: string,
    requiredPermissions: PermissionRequest[] = [],
): MethodInfo => ({ info, requiredPermissions });

// For a call of a network whose coin does not depend on the params.
export const getCoinPermission = (
    coin: string,
    permission: MethodPermission,
): PermissionRequest => ({ coin: asCoinSymbol(coin), permission });

// As Connect named them: a bitcoin network by its label, its name being the internal coin name, and
// any other network by its name, every testnet alike. A label of no network leaves the network out.
export const getNetworkLabel = (label: string, network?: CoinInfo | { name: string }) => {
    if (network && 'type' in network && network.type === 'bitcoin') {
        return label.replace('#NETWORK', network.label);
    }
    if (network) {
        const name = network.name.toLowerCase().includes('testnet') ? 'Testnet' : network.name;

        return label.replace('#NETWORK', name);
    }

    return label.replace('#NETWORK ', '');
};

// Names the network of multiple requests, unless they are of no network or of several ones.
export const getMultipleLabel = (label: string, networks: (CoinInfo | undefined)[]) => {
    // The networks of the requests, each once.
    const [network, ...otherNetworks] = networks.reduce((result: CoinInfo[], info?: CoinInfo) => {
        if (!info || result.find(i => i.shortcut === info.shortcut)) return result;

        return result.concat(info);
    }, []);

    return getNetworkLabel(label, otherNetworks.length ? undefined : network);
};

export const getPaths = (
    params: { bundle: { path: DerivationPath }[] } | { path: DerivationPath; bundle?: undefined },
) => getRequests(params).map(({ path }) => path);

// The account of a BIP44-like path, numbered from 1.
const getAccountIndex = (path: DerivationPath) =>
    fromHardenedPathPart(validatePath(path)[2] ?? 0) + 1;

// Names a single account by its number, multiple ones by what is exported of them.
export const getAddressExportInfo = (coinName: string, [path, ...otherPaths]: DerivationPath[]) =>
    path && !otherPaths.length
        ? `Export ${coinName} address for account #${getAccountIndex(path)}`
        : `Export multiple ${coinName} addresses`;

export const getPublicKeyExportInfo = (
    coinName: string,
    [path, ...otherPaths]: DerivationPath[],
) =>
    path && !otherPaths.length
        ? `Export ${coinName} public key for account #${getAccountIndex(path)}`
        : `Export multiple ${coinName} public keys`;
