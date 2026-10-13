jest.mock('@suite-common/message-system-core', () => ({
    ...jest.requireActual('@suite-common/message-system-core'),
    fetchRemoteConfigJws: jest.fn(),
    verifyConfigJws: jest.fn(),
}));

import { fetchRemoteConfigJws, verifyConfigJws } from '@suite-common/message-system-core';
import type { Action, Localization, MessageSystem } from '@suite-common/suite-types';

import { createMessageSystemOwner } from './message-system';
import type { MessageSystemCache, Store } from '../libs/store';

const content: Localization = { en: '', es: '', cs: '', de: '', fr: '', pt: '' };

type GetKillswitchActionParams = {
    conditions?: Action['conditions'];
    dismissible?: boolean;
};

const getKillswitchAction = ({
    conditions = [],
    dismissible = false,
}: GetKillswitchActionParams = {}): Action => ({
    conditions,
    message: {
        id: 'killswitch-message',
        priority: 100,
        dismissible,
        variant: 'critical',
        category: 'feature',
        content,
        feature: [{ domain: 'killswitch', flag: true }],
    },
});

const getConfig = (sequence: number, actions: Action[]): MessageSystem => ({
    version: 1,
    timestamp: '2026-01-01T00:00:00+00:00',
    sequence,
    actions,
});

const createTestStore = (cache?: MessageSystemCache) => {
    let messageSystemCache = cache;

    return {
        getMessageSystemCache: () => messageSystemCache,
        setMessageSystemCache: jest.fn((nextCache: MessageSystemCache) => {
            messageSystemCache = nextCache;
        }),
        clearMessageSystemCache: jest.fn(() => {
            messageSystemCache = undefined;
        }),
    } as unknown as Store & {
        setMessageSystemCache: jest.Mock;
        clearMessageSystemCache: jest.Mock;
    };
};

const logger = {
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
};

type CreateOwnerParams = {
    store: Store;
    isInterceptorInstalled?: boolean;
    isTorReady?: () => boolean;
};

const createOwner = ({
    store,
    isInterceptorInstalled = true,
    isTorReady = () => true,
}: CreateOwnerParams) =>
    createMessageSystemOwner({
        store,
        logger: logger as unknown as Parameters<typeof createMessageSystemOwner>[0]['logger'],
        isInterceptorInstalled: () => isInterceptorInstalled,
        isTorReady,
    });

describe('message system owner', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('refuses to fetch the config before the request interceptor is installed', async () => {
        const owner = createOwner({
            store: createTestStore(),
            isInterceptorInstalled: false,
        });

        await owner.acquireRemoteConfig();

        expect(fetchRemoteConfigJws).not.toHaveBeenCalled();
        expect(logger.error).toHaveBeenCalledWith(
            'message-system',
            expect.stringContaining('request interceptor'),
        );
    });

    it('does not fetch the config while Tor is wanted but not running yet', async () => {
        const owner = createOwner({
            store: createTestStore(),
            isTorReady: () => false,
        });

        await owner.acquireRemoteConfig();
        await owner.acquireRemoteConfig();

        expect(fetchRemoteConfigJws).not.toHaveBeenCalled();
        // A headless boot of a Tor profile never gets Tor running, so the postponement must not
        // be logged on every poll.
        expect(logger.warn).toHaveBeenCalledTimes(1);
    });

    it('fetches the config on the next attempt once Tor is no longer awaited', async () => {
        // Either Tor finished its bootstrap or the user disabled it: a postponed fetch must not
        // keep the process on the config it launched with.
        let isTorReady = false;
        const owner = createOwner({
            store: createTestStore(),
            isTorReady: () => isTorReady,
        });
        await owner.acquireRemoteConfig();

        isTorReady = true;
        jest.mocked(fetchRemoteConfigJws).mockResolvedValue('fresh-jws');
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(1, [getKillswitchAction()]));
        await owner.acquireRemoteConfig();

        expect(fetchRemoteConfigJws).toHaveBeenCalledTimes(1);
        expect(owner.getGate().isKillswitchActive).toBe(true);
    });

    it('closes the gate on a killswitch in the persisted config', () => {
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(10, [getKillswitchAction()]));
        const owner = createOwner({
            store: createTestStore({ configJws: 'persisted-jws', sequence: 10 }),
        });

        owner.loadPersistedConfig();

        expect(verifyConfigJws).toHaveBeenCalledWith('persisted-jws');
        expect(owner.getGate()).toStrictEqual({
            isKillswitchActive: true,
            killswitchMessageId: 'killswitch-message',
        });
    });

    it('leaves a dismissible killswitch to the renderer', () => {
        jest.mocked(verifyConfigJws).mockReturnValue(
            getConfig(10, [getKillswitchAction({ dismissible: true })]),
        );
        const owner = createOwner({
            store: createTestStore({ configJws: 'persisted-jws', sequence: 10 }),
        });

        owner.loadPersistedConfig();

        expect(owner.getGate().isKillswitchActive).toBe(false);
    });

    it.each([
        ['closes the gate of a targeted desktop version', { desktop: '<=27.1.0' }, true],
        ['keeps the gate of a fixed desktop version open', { desktop: '<27.1.0' }, false],
        ['ignores a killswitch for web', { desktop: '!', web: '*' }, false],
    ])('%s', (_description, environment, isKillswitchActive) => {
        jest.replaceProperty(process, 'env', { ...process.env, VERSION: '27.1.0' });
        jest.mocked(verifyConfigJws).mockReturnValue(
            getConfig(10, [
                getKillswitchAction({
                    conditions: [{ environment: { mobile: '!', web: '!', ...environment } }],
                }),
            ]),
        );
        const owner = createOwner({
            store: createTestStore({ configJws: 'persisted-jws', sequence: 10 }),
        });

        owner.loadPersistedConfig();

        expect(owner.getGate().isKillswitchActive).toBe(isKillswitchActive);
    });

    it('keeps the gate as it is when a config cannot be downloaded or does not verify', async () => {
        const store = createTestStore({ configJws: 'persisted-jws', sequence: 10 });
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(10, [getKillswitchAction()]));
        const owner = createOwner({ store });
        owner.loadPersistedConfig();

        jest.mocked(fetchRemoteConfigJws).mockRejectedValueOnce(new Error('Failed to fetch'));
        await owner.acquireRemoteConfig();
        expect(owner.getGate().isKillswitchActive).toBe(true);

        jest.mocked(fetchRemoteConfigJws).mockResolvedValueOnce('tampered-jws');
        jest.mocked(verifyConfigJws).mockImplementationOnce(() => {
            throw Error('Config authenticity is invalid');
        });
        await owner.acquireRemoteConfig();
        expect(owner.getGate().isKillswitchActive).toBe(true);
        expect(store.setMessageSystemCache).not.toHaveBeenCalled();
    });

    it('keeps the gate open when the persisted config does not verify', () => {
        jest.mocked(verifyConfigJws).mockImplementation(() => {
            throw Error('Config authenticity is invalid');
        });
        const store = createTestStore({ configJws: 'tampered-jws', sequence: 10 });
        const owner = createOwner({ store });

        owner.loadPersistedConfig();

        expect(owner.getGate().isKillswitchActive).toBe(false);
        expect(store.clearMessageSystemCache).toHaveBeenCalled();
        expect(logger.error).toHaveBeenCalledWith(
            'message-system',
            expect.stringContaining('Config authenticity is invalid'),
        );
    });

    it('does not let an unverifiable cache block a config with a lower sequence', async () => {
        jest.mocked(verifyConfigJws).mockImplementation(() => {
            throw Error('Config authenticity is invalid');
        });
        // A profile carried from a dev build to a codesign one verifies against another key, so
        // its sequence may well be above the one the other channel's config is at.
        const store = createTestStore({ configJws: 'other-key-jws', sequence: 120 });
        const owner = createOwner({ store });
        owner.loadPersistedConfig();

        jest.mocked(fetchRemoteConfigJws).mockResolvedValue('stable-jws');
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(40, [getKillswitchAction()]));
        await owner.acquireRemoteConfig();

        expect(store.setMessageSystemCache).toHaveBeenCalledWith({
            configJws: 'stable-jws',
            sequence: 40,
        });
        expect(owner.getGate().isKillswitchActive).toBe(true);
    });

    it('refuses an acquired config that rolls the sequence back', async () => {
        const store = createTestStore({ configJws: 'persisted-jws', sequence: 10 });
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(10, [getKillswitchAction()]));
        const owner = createOwner({ store });
        owner.loadPersistedConfig();

        jest.mocked(fetchRemoteConfigJws).mockResolvedValue('rolled-back-jws');
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(9, []));
        await owner.acquireRemoteConfig();

        expect(store.setMessageSystemCache).not.toHaveBeenCalled();
        expect(owner.getGate().isKillswitchActive).toBe(true);
    });

    it('opens the gate again when a newer config drops the killswitch', async () => {
        const store = createTestStore({ configJws: 'persisted-jws', sequence: 10 });
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(10, [getKillswitchAction()]));
        const owner = createOwner({ store });
        const listener = jest.fn();
        owner.loadPersistedConfig();
        owner.subscribe(listener);

        jest.mocked(fetchRemoteConfigJws).mockResolvedValue('newer-jws');
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(11, []));
        await owner.acquireRemoteConfig();

        expect(store.setMessageSystemCache).toHaveBeenCalledWith({
            configJws: 'newer-jws',
            sequence: 11,
        });
        expect(listener).toHaveBeenCalledWith({
            isKillswitchActive: false,
            killswitchMessageId: undefined,
        });
    });

    it('does not fetch again before the fetch interval elapsed', async () => {
        const store = createTestStore({ configJws: 'persisted-jws', sequence: 10 });
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(10, []));
        jest.mocked(fetchRemoteConfigJws).mockResolvedValue('persisted-jws');
        const owner = createOwner({ store });
        await owner.acquireRemoteConfig();

        await owner.acquireRemoteConfig();

        expect(fetchRemoteConfigJws).toHaveBeenCalledTimes(1);
    });

    it('does not persist a config whose JWS did not change', async () => {
        const store = createTestStore({ configJws: 'persisted-jws', sequence: 10 });
        jest.mocked(verifyConfigJws).mockReturnValue(getConfig(10, []));
        const owner = createOwner({ store });
        owner.loadPersistedConfig();

        jest.mocked(fetchRemoteConfigJws).mockResolvedValue('persisted-jws');
        await owner.acquireRemoteConfig();

        expect(store.setMessageSystemCache).not.toHaveBeenCalled();
    });
});
