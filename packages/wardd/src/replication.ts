// Whether the WARD owner's records reach other hosts, and if not, why. A relay refusal never fails
// a write, as the record is in the local store; it only leaves other hosts behind. Evolu
// acknowledges no single record, so "replicating" means connected, with the last full
// synchronization answered without a refusal.
//
// Neither the relay nor Evolu asks for refused records again, so once the owner has more storage
// `resync` starts a full synchronization. Like Suite, wardd does not connect an unfunded owner (the
// relay would turn it away and Evolu back off for up to half a minute) until the Quota Manager
// reports storage for it or cannot be asked.
import { wardStorageNeed } from '@trezor/ward-core';

export type ReplicationReason =
    /** No relay is configured: the store is local only. */
    | 'no_relay'
    /** The Quota Manager holds no storage for the owner, so the relay does not admit it. */
    | 'no_registration'
    /** The relay refused a write: the owner's storage is used up. */
    | 'quota_full'
    /** The relay cannot be reached, or turns the owner away for a reason the QM does not show. */
    | 'relay_unreachable';

export interface ReplicationStatus {
    state: 'local' | 'replicating' | 'not_replicating';
    reason?: ReplicationReason;
    /** The Evolu owner the relay keys the records by. */
    ownerId: string;
    /** What the relay stores for the owner, estimated from the local records. */
    storedBytes: number;
    /** The owner's limit at the Quota Manager; null if it holds none, absent if not asked. */
    limitBytes?: number | null;
    /** Local records other hosts may not have yet. */
    waiting: number;
    /** What the wallet integration should allocate for the owner now; 0 when enough. */
    needBytes: number;
}

/** How long after the relay's answer a refusal may still arrive (it crosses Evolu's workers). */
export const REPLICATION_GRACE_MS = 1_000;

const QUOTA_CACHE_MS = 5_000;

export interface RelayLinkOptions {
    ownerId: string;
    hasRelay: boolean;
    /** The owner's limit at the Quota Manager (null: none); absent when no QM is configured. */
    askLimit?: () => Promise<number | null>;
    /** Begins synchronizing the owner with the relay; called once. */
    start: () => void;
    resync: () => void;
    /** The bytes the relay stores for the owner, estimated. */
    storedBytes: () => number;
    now?: () => number;
    graceMs?: number;
    /** How long `status` waits for the relay's answer after it started or resynchronized. */
    settleMs?: number;
}

const DEFAULT_SETTLE_MS = 3_000;

// Storage may come from another host of the wallet, or from Suite, without this wardd asking.
const RECHECK_MS = 60_000;

export class RelayLink {
    private connected = false;
    private refused = false;
    private limitAtRefusal: number | null | undefined;
    // A refusal that arrives soon after a resync may answer a write sent before it. It counts
    // against the limit the resync left behind, so the larger limit gets one more resync; once per
    // limit, so a relay that really is full is not resynchronized again and again.
    private limitBeforeResync: number | null | undefined;
    private retriedUnder: number | null | undefined;
    // Records written but not yet known to have reached the relay.
    private readonly waitingKeys = new Set<string>();
    // Records written while healthy, kept until a refusal can no longer concern them.
    private recent: { key: string; at: number }[] = [];
    // A full synchronization is under way; the relay's answer confirms it.
    private confirming = false;
    private confirmTimer: ReturnType<typeof setTimeout> | undefined;
    private quota: { at: number; limit: number | null } | undefined;
    private started = false;
    private disposed = false;
    // A refusal from before the last resync is stale.
    private resyncedAt: number | undefined;
    private recheck: ReturnType<typeof setInterval> | undefined;

    constructor(private readonly opts: RelayLinkOptions) {}

    private now() {
        return (this.opts.now ?? Date.now)();
    }

    private get grace() {
        return this.opts.graceMs ?? REPLICATION_GRACE_MS;
    }

    private get healthy() {
        return this.connected && !this.refused;
    }

    /** A local record was stored. */
    stored(key: string): void {
        if (!this.opts.hasRelay) return;
        if (this.healthy && !this.confirming) {
            const now = this.now();
            this.recent = this.recent.filter(r => now - r.at <= this.grace);
            this.recent.push({ key, at: now });
        } else {
            this.waitingKeys.add(key);
        }
    }

    /** The relay connection opened: Evolu starts a full synchronization by itself. */
    opened(): void {
        this.connected = true;
        this.startConfirming();
    }

    /** The relay connection closed, or failed to open. */
    disconnected(): void {
        this.connected = false;
        this.confirming = false;
        clearTimeout(this.confirmTimer);
        // Whatever was in flight may not have arrived.
        for (const r of this.recent) this.waitingKeys.add(r.key);
        this.recent = [];
    }

    /** The relay sent a message for the owner: an answer to what was sent before it. */
    answered(): void {
        if (!this.confirming || this.refused) return;
        clearTimeout(this.confirmTimer);
        this.confirmTimer = setTimeout(() => {
            if (this.disposed || !this.confirming || this.refused || !this.connected) return;
            this.confirming = false;
            this.waitingKeys.clear();
        }, this.grace);
    }

    /**
     * The relay refused a write for lack of storage, at `at` when known. A refusal from before the
     * last resync predates the storage it followed; the resync brings a fresh one if still short.
     */
    refusedForQuota(at?: number): void {
        if (at !== undefined && this.resyncedAt !== undefined && at < this.resyncedAt) return;
        // Evolu may report one refusal more than once.
        if (this.refused) return;
        this.refused = true;
        this.confirming = false;
        clearTimeout(this.confirmTimer);
        // A limit above the one refused under is worth a resync. The fresh look may answer after
        // an allocation, and limits only grow, so it may lower the cached limit but never raise it.
        // With nothing cached the limit stays unknown, and any limit seen later is worth a resync.
        const current = this.quota?.limit;
        const inFlight =
            this.resyncedAt !== undefined && (at ?? this.now()) - this.resyncedAt <= this.grace;
        if (inFlight && current !== this.retriedUnder) {
            this.retriedUnder = current;
            this.limitAtRefusal = this.limitBeforeResync;
        } else {
            this.limitAtRefusal = current;
        }
        void this.limit(true).then(limit => {
            if (this.refused && this.limitAtRefusal !== undefined) {
                this.noteLimitSinceRefusal(limit);
            }
        });
        const now = this.now();
        for (const r of this.recent) if (now - r.at <= this.grace) this.waitingKeys.add(r.key);
        this.recent = [];
    }

    private noteLimitSinceRefusal(limit: number | null | undefined): void {
        if (typeof limit !== 'number') return;
        this.limitAtRefusal =
            typeof this.limitAtRefusal === 'number' ? Math.min(this.limitAtRefusal, limit) : limit;
    }

    /**
     * Synchronizes at once without a Quota Manager, otherwise once it reports storage for the
     * owner (or cannot be asked).
     */
    begin(): void {
        if (!this.opts.hasRelay) return;
        if (!this.opts.askLimit) {
            this.start();

            return;
        }
        void this.status();
        this.recheck = setInterval(() => {
            if (!this.started || this.refused) void this.status();
        }, RECHECK_MS);
        this.recheck.unref?.();
    }

    private start() {
        if (this.started || this.disposed) return;
        this.started = true;
        this.opts.start();
    }

    /** Start a full synchronization: after an allocation, or when asked. */
    resync(): void {
        if (!this.opts.hasRelay || this.disposed) return;
        if (!this.started) {
            this.start();

            return;
        }
        this.limitBeforeResync = this.limitAtRefusal;
        this.refused = false;
        this.resyncedAt = this.now();
        this.startConfirming();
        this.opts.resync();
    }

    // Waits briefly for the synchronization just started to be answered or refused.
    private async settle() {
        const end = this.now() + (this.opts.settleMs ?? DEFAULT_SETTLE_MS);
        while (!this.disposed && this.now() < end) {
            if (this.refused || (this.connected && !this.confirming)) return;
            await new Promise(resolve => setTimeout(resolve, 50));
        }
    }

    private startConfirming() {
        this.confirming = true;
        clearTimeout(this.confirmTimer);
    }

    private async limit(fresh: boolean): Promise<number | null | undefined> {
        if (!this.opts.askLimit) return undefined;
        if (!fresh && this.quota && this.now() - this.quota.at < QUOTA_CACHE_MS) {
            return this.quota.limit;
        }
        try {
            const limit = await this.opts.askLimit();
            this.quota = { at: this.now(), limit };

            return limit;
        } catch {
            // An unreachable QM leaves the reason to what the relay shows.
            return this.quota?.limit;
        }
    }

    /**
     * The current status. Asks the Quota Manager, if configured; when the owner has gained
     * storage (its first, or more since the relay refused it), starts synchronizing and waits a
     * moment for the relay's answer.
     */
    async status(): Promise<ReplicationStatus> {
        const storedBytes = this.opts.storedBytes();
        const base = { ownerId: this.opts.ownerId, storedBytes, waiting: this.waitingKeys.size };
        if (!this.opts.hasRelay)
            return { ...base, state: 'local', reason: 'no_relay', needBytes: 0 };

        const limit = await this.limit(this.refused || !this.connected);
        if (!this.started && limit !== null) {
            this.start();
            await this.settle();
        } else if (
            this.refused &&
            typeof limit === 'number' &&
            (this.limitAtRefusal === undefined || limit > (this.limitAtRefusal ?? 0))
        ) {
            this.resync();
            await this.settle();
        }
        const needBytes =
            limit === undefined
                ? 0
                : wardStorageNeed({ storedBytes, limitBytes: limit, refused: this.refused });
        const withLimit = limit === undefined ? base : { ...base, limitBytes: limit };
        const notReplicating = (reason: ReplicationReason): ReplicationStatus => ({
            ...withLimit,
            waiting: this.waitingKeys.size,
            state: 'not_replicating',
            reason,
            needBytes,
        });
        if (limit === null) return notReplicating('no_registration');
        if (!this.connected) return notReplicating('relay_unreachable');
        if (this.refused) return notReplicating('quota_full');

        return { ...withLimit, waiting: this.waitingKeys.size, state: 'replicating', needBytes };
    }

    close(): void {
        this.disposed = true;
        clearTimeout(this.confirmTimer);
        clearInterval(this.recheck);
    }
}
