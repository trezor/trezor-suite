import { getNetwork } from '@suite-common/wallet-config';
import {
    type CoinSymbol,
    type EnabledNetwork,
    GRANTABLE_PERMISSIONS,
    type PermissionRequest,
    asCoinSymbol,
    isCoinSymbol,
} from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isArrayMember } from '@trezor/utils';
import { unique } from '@trezor/utils/src/unique';

import {
    CALL_SOURCE_DEEPLINK,
    CALL_SOURCE_MCP,
    CALL_SOURCE_WALLETCONNECT,
    type ConnectCallSource,
    type ConnectProcessInfo,
    UNKNOWN_PROCESS,
} from './connectPopupTypes';

// A `PermissionRequest.coin` is the canonical lowercase `CoinSymbol`: call-derived permissions are
// lowercased in `coinPerm`, host-declared ones in `sanitizeRequestedPermissions`. Everything below
// therefore compares coins with `===`.

// There are permissions that depend on a coin, e.g. `read_address` for Bitcoin.
// There are also permissions that are not scoped to a coin, e.g. `management`.
export type GroupedPermissions = {
    coin?: CoinSymbol;
    permissions: PermissionRequest['permission'][];
};

// When a coin group is collapsed, at most this many permission icons are
// previewed next to its heading (shared by the web and native UIs).
export const PERMISSION_PREVIEW_LIMIT = 6;

/**
 * Map a `PermissionRequest.coin` (the canonical lowercase `CoinSymbol`, e.g.
 * `btc`, `eth`, `ltc`) to a human-readable network name. Falls back to the
 * upper-case shortcut when the coin is not known to suite (e.g. an altcoin
 * recognised only by `@trezor/connect`).
 */
export const getCoinLabel = (shortcut: string): string => {
    const key = shortcut.toLowerCase() as NetworkSymbol;

    return getNetwork(key)?.name ?? shortcut.toUpperCase();
};

// Icon shown for each permission. These names exist in both the web icon set and
// the mobile icon font, so the web and native permission UIs render identical
// glyphs. Typed as plain strings here (the shared package has no icon-library
// dependency); each platform validates the value against its own `IconName` at
// the call site.
export const permissionIcons = {
    read_address: 'eye',
    read_xpub: 'key',
    read_account_info: 'wallet',
    read_features: 'cpu',
    sign: 'signature',
    sign_message: 'notePencil',
    verify_message: 'sealCheck',
    management: 'gearSix',
    push_tx: 'broadcast',
    internal: 'cube',
} as const satisfies Record<PermissionRequest['permission'], string>;

export const permissionsAreCovered = (
    requested: PermissionRequest[],
    granted: PermissionRequest[],
): boolean =>
    // On native, an app remembered before 26.7.1 rehydrates without `allowedPermissions` (formerly
    // `types`), so `granted` can be undefined. It must cover nothing, so the user is asked again.
    Array.isArray(granted) &&
    requested.every(req =>
        granted.some(g => g.permission === req.permission && g.coin === req.coin),
    );

// Browsers send these for every sandboxed or local page, so every caller holding one would compare
// equal to every other caller holding it.
const UNESTABLISHED_ORIGINS: ReadonlySet<string> = new Set(['', 'null']);

/**
 * Whether `origin` can name a caller: not empty, `null`, a wildcard anywhere or padded, and, unless
 * `allowSchemeOnly` is set, not a scheme without a host (`myapp://`).
 */
const isSpecificOrigin = (origin: unknown, { allowSchemeOnly = false } = {}): boolean =>
    typeof origin === 'string' &&
    origin === origin.trim() &&
    !UNESTABLISHED_ORIGINS.has(origin) &&
    !origin.includes('*') &&
    (allowSchemeOnly || !origin.endsWith('://'));

/** Whether `origin` identifies a caller: a host, an extension id, or a scheme with a host. */
export const isEstablishedOrigin = (origin: unknown): boolean => isSpecificOrigin(origin);

// A deeplink callback without a host leaves only its scheme (`scheme:///connect` from Expo's
// `Linking.createURL`): that is the whole identity its caller declares, so it stays rememberable.
// A desktop renderer can send `file://`; an identified process does not make that origin the app's
// own, so it is asked about every call instead.
const isRememberableOrigin = (source: ConnectCallSource): boolean =>
    isSpecificOrigin(source.origin, { allowSchemeOnly: source.type === CALL_SOURCE_DEEPLINK });

/**
 * Whether permissions remembered for `app` belong to the caller `source`: the same type, origin and
 * process. Both origins must identify the caller, or a grant could be reused by another one.
 */
export const isSameConnectApp = (app: ConnectCallSource, source: ConnectCallSource): boolean =>
    isRememberableOrigin(app) &&
    isRememberableOrigin(source) &&
    app.type === source.type &&
    app.origin === source.origin &&
    app.process?.fullPath === source.process?.fullPath;

// A process is told apart from other processes of the same origin only by its full path (see
// `isSameConnectApp`), so a blank path identifies nothing — just like the `UNKNOWN_PROCESS`
// placeholder Suite substitutes when the main process could not identify the caller at all. The
// path is checked for being a string because persisted grants reach this predicate unvalidated
// (see the `storageLoad` case of `connectPopupReducer`), and such an entry must be dropped, not
// thrown on.
export const isIdentifiedProcess = (process: ConnectProcessInfo): boolean =>
    typeof process.fullPath === 'string' &&
    process.fullPath.trim() !== '' &&
    process.fullPath !== UNKNOWN_PROCESS.fullPath;

/**
 * Permissions are remembered only for a caller that can be told apart: an origin that identifies it
 * (a deeplink may declare a scheme alone) and a process that is absent (web, deeplink) or
 * identified. WalletConnect is excluded (its consent lives in its session); MCP needs an identified
 * process, its origin being a constant.
 *
 * A call is still processed without one of these: it is asked about every time instead, except
 * WalletConnect, whose consent lives in its session.
 */
export const canRememberPermissions = (source: ConnectCallSource): boolean =>
    source.type !== CALL_SOURCE_WALLETCONNECT &&
    isRememberableOrigin(source) &&
    (source.type === CALL_SOURCE_MCP
        ? !!source.process && isIdentifiedProcess(source.process)
        : !source.process || isIdentifiedProcess(source.process));

export const groupPermissionsByCoin = (permissions: PermissionRequest[]): GroupedPermissions[] => {
    const order: (CoinSymbol | undefined)[] = [];
    const byCoin = new Map<CoinSymbol | undefined, PermissionRequest['permission'][]>();

    for (const { coin, permission } of permissions) {
        if (!byCoin.has(coin)) {
            byCoin.set(coin, []);
            order.push(coin);
        }
        byCoin.get(coin)!.push(permission);
    }

    const coinFirst = order.filter((c): c is CoinSymbol => c !== undefined);
    const groups: GroupedPermissions[] = coinFirst.map(coin => ({
        coin,
        permissions: unique(byCoin.get(coin)!),
    }));
    if (byCoin.has(undefined)) {
        groups.push({ permissions: unique(byCoin.get(undefined)!) });
    }

    return groups;
};

// Runtime guard narrowing the untrusted `permission` value against the imported grantable set,
// mirroring `isCoinSymbol` for coins.
const isGrantablePermission = (value: string): value is PermissionRequest['permission'] =>
    isArrayMember(value, GRANTABLE_PERMISSIONS);

// Sanitize the host-declared `requestedPermissions`: drop entries whose permission is not
// grantable, `push_tx` on deeplinks, and unknown coins; lowercase each `coin` to its `CoinSymbol`.
//
// Untrusted input — nothing schema-validates it on either handshake, hence `unknown` and the shape
// checks. Malformed input is dropped rather than thrown on, because this runs before
// `initiateCall`: a throw there fails every later call from that app with an unactionable error.
// Entries are never spread, so attacker-chosen keys cannot reach the consent UI or the grant.
export const sanitizeRequestedPermissions = (
    requested: unknown,
    isDeeplink: boolean,
): PermissionRequest[] =>
    Array.isArray(requested)
        ? requested.flatMap((entry): PermissionRequest[] => {
              const { permission, coin } = (entry ?? {}) as {
                  permission?: unknown;
                  coin?: unknown;
              };
              if (typeof permission !== 'string' || !isGrantablePermission(permission)) return [];
              if (permission === 'push_tx' && isDeeplink) return [];
              // Only an absent coin means coin-less. A malformed one is dropped, not widened —
              // a coin-less grant is device-wide, so widening would fail open.
              if (coin === undefined) return [{ permission }];
              if (typeof coin !== 'string') return [];
              const symbol = coin.toLowerCase();

              return isCoinSymbol(symbol) ? [{ permission, coin: symbol }] : [];
          })
        : [];

// Lowercase each permission's `coin` to its `CoinSymbol`. Normalizes grants persisted before coins
// were canonicalized at the source.
export const canonicalizePermissionCoins = (
    permissions: PermissionRequest[],
): PermissionRequest[] =>
    permissions.map(permission =>
        permission.coin === undefined
            ? permission
            : { ...permission, coin: asCoinSymbol(permission.coin.toLowerCase()) },
    );

// Union two permission lists, de-duplicated by (permission, coin). `base` comes first, so on a
// collision its entry wins.
export const mergePermissions = (
    base: PermissionRequest[],
    extra: PermissionRequest[],
): PermissionRequest[] => {
    const seen = new Set<string>();
    const out: PermissionRequest[] = [];
    for (const permission of [...base, ...extra]) {
        const key = `${permission.permission}:${permission.coin ?? ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(permission);
    }

    return out;
};

// Today `enabledNetworks` only gates Cardano `derive_cardano`, so project ONLY Cardano grants;
// grants for other coins stay pure authorization for now.
// TODO(#23879): generalize once enabledNetworks drives more than Cardano derivation.
const CARDANO_COINS: ReadonlySet<CoinSymbol> = new Set(['ada', 'tada']);

/** Projects granted per-coin permissions into the Cardano networks to enable in `@trezor/connect`. */
export const deriveCardanoEnabledNetworks = (
    permissions: PermissionRequest[],
): EnabledNetwork[] => {
    const seen = new Set<CoinSymbol>();
    const enabledNetworks: EnabledNetwork[] = [];
    for (const { coin } of permissions) {
        if (!coin || !CARDANO_COINS.has(coin) || seen.has(coin)) continue;
        seen.add(coin);
        enabledNetworks.push({ coin });
    }

    return enabledNetworks;
};
