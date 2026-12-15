import { type TorStatus } from '@suite/tor-types';
import { appsEmbeddingEntryId } from '@suite-common/apps-embedding';
import { httpsUrl } from '@suite-common/schemas/src/general/url';
import { z } from '@trezor/zod';

import { type ExtractUndefined } from './methods';

export type SuiteThemeVariant = 'light' | 'dark' | 'system';

export type TorStatusEvent = {
    type: TorStatus;
    message?: string;
};

export type BootstrapTorEvent =
    | {
          type: 'slow';
      }
    | {
          type: 'progress';
          summary: string;
          progress: {
              current: number;
              total: number;
          };
      }
    | {
          type: 'error';
          message: string;
      };

export type HandshakeEvent =
    | {
          type: 'progress';
          message?: string;
          progress: {
              current: number;
              total: number;
          };
      }
    | {
          type: 'message';
          message: string;
      }
    | {
          type: 'error';
          message: string;
      };

export type HandshakeClient = {
    legacyBioAuthEnabled: boolean;
};

export type HandshakeInit = {
    statePatch?: Record<string, any>;
};

export type HandshakeTorModule = {
    shouldRunTor: boolean;
};

export type TorSettings = {
    useExternalTor: boolean;
    externalPort: number;
};

export type TraySettings = {
    showOnTray: boolean;
};

export type HandshakeElectron = {
    protocol?: string;
    desktopUpdate?: {
        allowPrerelease: boolean;
        isAutomaticUpdateEnabled: boolean;
        firstRun?: string; // string => contains the version of the updated Suite
    };
    paths: {
        userDir: string;
        binDir: string;
    };
    urls: {
        httpReceiver: string;
    };
};

export interface LoggerConfig {
    level?: 'mute' | 'error' | 'warn' | 'info' | 'debug';
    writeToDisk?: boolean;
}

export interface UpdateInfo {
    version: string;
    releaseDate: string;
    isManualCheck?: boolean;
    downloadedFile?: string;
    prerelease?: boolean;
    changelog?: string;
}

export type UpdateProgress = Partial<{
    total: number;
    delta: number;
    transferred: number;
    percent: number;
    bytesPerSecond: number;
    verifying: boolean;
}>;

// TODO: `desktop-app-api` does not depend on `desktop-app-main`, but it could reuse many of its types.
export type Status = {
    service: boolean;
    process: boolean;
};

// todo: duplicate, see prev comment
export type BridgeSettings = {
    doNotStartOnStartup: boolean;
    /**
     * Which usb library the bundled node-bridge uses. Read at bridge cold-start; a change applies
     * on the next app launch. Undefined = 'legacy' (the safe default). Desktop-only.
     */
    usbImplementation?: 'legacy' | 'nusb';
};

export type BioAuthSettings = {
    enabled: boolean;
};

export type InvokeResult<Payload = undefined> =
    ExtractUndefined<Payload> extends undefined
        ? { success: true; payload?: Payload } | { success: false; error: string; code?: string }
        : { success: true; payload: Payload } | { success: false; error: string; code?: string };

export type ConnectPopupCall = {
    id: string;
    connectionId?: string;
    method: string;
    payload: any;
    sourceType?: string;
    process?: {
        name: string;
        warning: boolean;
        fullPath: string;
        icon?: string;
    };
    origin: string;
    manifest: {
        appName: string;
        appIcon?: string;
        appUrl: string;
        email: string;
        npmVersion?: string;
    };
    // Mirrors connect's `PermissionRequest`, inlined to keep this package free of a
    // `@trezor/connect` dependency — same as `manifest` above.
    requestedPermissions?: { permission: string; coin?: string }[];
};

export type ConnectPopupCancel = {
    error?: string;
    callId?: string;
    connectionId: string;
};

export type ConnectPopupResponse = {
    id: string;
} & (
    | {
          success: true;
          payload: any;
      }
    | {
          success: false;
          payload: any; // for backward compatibility with v9
          error: any;
      }
);

const wardStorageTable = z.enum(['wardLink', 'wardAttestation']);

export type WardStorageTable = z.infer<typeof wardStorageTable>;

// The shapes wardd's process sends: an id it makes with `crypto.randomUUID()`, the owner key
// (the SHA-256 wardd keys a wallet's store by, never the WARD owner secret), a ward id as wardd
// normalizes it, and wardd's `linkId` or `attestationId` as the row key.
const wardStoreId = z
    .string()
    .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const wardOwnerKey = z.string().regex(/^[0-9a-f]{64}$/);
const wardId = z.string().regex(/^(?:[0-9a-f]{2})+$/);
const wardRowKey = z.string().regex(/^[0-9a-f]{32}$/);
const wardToCounter = z.number().int().min(0).max(0xffffffff);

/**
 * What wardd's process, run by Suite desktop, asks of its store of a wallet, which the renderer
 * keeps. The main process relays it and checks it on the way.
 */
export const wardStorageOp = z.discriminatedUnion('op', [
    z.strictObject({ op: z.literal('open'), storeId: wardStoreId, ownerKey: wardOwnerKey, wardId }),
    z.strictObject({ op: z.literal('rows'), storeId: wardStoreId, table: wardStorageTable }),
    z.strictObject({
        op: z.literal('upsert'),
        storeId: wardStoreId,
        table: wardStorageTable,
        rowKey: wardRowKey,
        toCounter: wardToCounter,
        body: z.string(),
    }),
    z.strictObject({ op: z.literal('close'), storeId: wardStoreId }),
]);

export type WardStorageOp = z.infer<typeof wardStorageOp>;

const wardStoragePersistence = z.enum(['Unknown', 'NotPersisted', 'Persisted']);

export type WardStoragePersistence = z.infer<typeof wardStoragePersistence>;

/** Codes only: an answer never carries an owner key, a ward id, a row or an error text. */
const wardStorageErrorCode = z.enum([
    // The main process (`bad_request` also from the renderer).
    'bad_request',
    'renderer_unavailable',
    'timeout',
    // The renderer.
    'unknown_owner',
    'unknown_store',
    'storage_unavailable',
    // The renderer, for an upsert.
    'not_persisted',
    'append_failed',
]);

export type WardStorageErrorCode = z.infer<typeof wardStorageErrorCode>;

/**
 * One value written to a row's `body` or `wardId`, from the history of the owner's database: the
 * row's id (Evolu's 16 id bytes as hex), the column and a string value.
 */
const wardStorageHistoryEntry = z.strictObject({
    id: z.string().regex(/^[0-9a-f]{32}$/),
    column: z.enum(['body', 'wardId']),
    value: z.string(),
});

export type WardStorageHistoryEntry = z.infer<typeof wardStorageHistoryEntry>;

const wardStorageSuccess = z.strictObject({
    ok: z.literal(true),
    // For `open`.
    persistence: wardStoragePersistence.optional(),
    // For `rows`: every value ever written to the body and ward id of the table's rows, oldest
    // first. wardd reads a ward from it, as its own Evolu store does, since any holder of the
    // owner key can rewrite, delete or move a row.
    history: z.array(wardStorageHistoryEntry).optional(),
});

const wardStorageFailure = z.strictObject({
    ok: z.literal(false),
    error: wardStorageErrorCode,
});

export type WardStorageResult =
    z.infer<typeof wardStorageSuccess> | z.infer<typeof wardStorageFailure>;

/** Main to renderer; the id is `${generation}-${seq}`, made by the main process. */
export type WardStorageRequest = WardStorageOp & { id: string };

export const wardStorageResponse = z.discriminatedUnion('ok', [
    wardStorageSuccess.extend({ id: z.string() }),
    wardStorageFailure.extend({ id: z.string() }),
]);

export type WardStorageResponse = z.infer<typeof wardStorageResponse>;

export const inAppBrowserBounds = z.strictObject({
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number(),
});

export type InAppBrowserBounds = z.infer<typeof inAppBrowserBounds>;

/**
 * A catalog entry is named, never described: the host resolves its page and both of its navigation
 * allowlists from the catalog, so that the session an entry keeps on disk only ever runs the site
 * the catalog assigned to it, within the limits the catalog gave it.
 */
const inAppBrowserOpenCatalogEntryPayload = z.strictObject({
    kind: z.literal('catalog-entry'),
    entryId: appsEmbeddingEntryId,

    /**
     * The locale Suite runs in, e.g. `cs-CZ`, for an entry whose page depends on it. Held to the
     * shape of Suite's own locale tags: the catalog looks it up by key and falls back for a tag it
     * does not know.
     */
    locale: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/),
});

/**
 * Only for demo purposes. Prod. code will pass solely a catalog entry, no custom URLs are going to
 * be allowed. A custom url declares nothing: it opens in the shared in-memory session and may
 * neither leave its origin nor open a window.
 */
const inAppBrowserOpenCustomUrlPayload = z.strictObject({
    kind: z.literal('custom-url'),
    url: httpsUrl,
});

export const inAppBrowserOpenPayload = z.discriminatedUnion('kind', [
    inAppBrowserOpenCatalogEntryPayload,
    inAppBrowserOpenCustomUrlPayload,
]);

export type InAppBrowserOpenPayload = z.infer<typeof inAppBrowserOpenPayload>;

/**
 * Events forwarded from the main-process WebContentsView host
 */
export type InAppBrowserHostEvent =
    | { type: 'navigated'; url: string }
    // Not a log line but the state the in-app browser bar renders from: which history buttons are
    // live and what the address field shows. The renderer cannot derive any of it — the history
    // belongs to a WebContents it has no handle on — so the host pushes it on every navigation and
    // once when the view opens.
    | { type: 'navigation-state'; url: string; canGoBack: boolean; canGoForward: boolean }
    | { type: 'loaded'; url: string }
    // Without a url when the host refused the request before it had a page to open — a catalog
    // entry it does not know.
    | { type: 'load-failed'; url?: string; error: string }
    // Spelled out rather than imported from `@suite-common/apps-embedding`, like the rest of this
    // union. The renderer maps one onto the other, so a member added here and not there stops
    // compiling at that mapping.
    | {
          type: 'window-open-attempt';
          url: string;
          outcome: 'denied' | 'opened-in-app';
      }
    | { type: 'navigation-blocked'; url: string };
