import fs from 'fs';
import path from 'path';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type SuiteSettingsState, suiteSettingsInitialState } from '@suite/settings';
import { suiteLifecycleInitialState } from '@suite/suite-lifecycle';
import { deviceActions, prepareDeviceReducer } from '@suite-common/device';
import { type MetadataState } from '@suite-common/metadata-types';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { initialWalletSettingsState, prepareAccountsReducer } from '@suite-common/wallet-core';
import { mockSetAccountAddMetadata } from '@suite-common/wallet-core/mocks';
import TrezorConnect from '@trezor/connect';
import { createMockDeps } from '@trezor/dependency-injection';
import { asWalletDescriptor } from '@trezor/device-utils';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';
import { createDeferred } from '@trezor/utils';

import * as fixtures from './__fixtures__/metadataActions';
import * as metadataActions from './metadataActions';
import * as metadataLabelingActions from './metadataLabelingActions';
import * as metadataProviderActions from './metadataProviderThunks';
import { type MetadataRootState, metadataReducer } from './metadataReducer';
import * as metadataThunks from './metadataThunks';
import * as metadataUtils from './metadataUtils';
import { DropboxProvider } from './providers/DropboxProvider';
import { InMemoryTestProvider } from './providers/InMemoryTestProvider';

const deviceReducer = prepareDeviceReducer({
    actionTypes: {
        setDeviceMetadata: mockActionType('setDeviceMetadata'),
        setDeviceMetadataPasswords: mockActionType('setDeviceMetadataPasswords'),
        storageLoad: mockActionType('storageLoad'),
    },
    reducers: {
        setDeviceMetadataPasswordsReducer: mockReducer(),
        setDeviceMetadataReducer: mockReducer(),
        storageLoadDevices: mockReducer(),
    },
});
const accountsReducer = prepareAccountsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    actions: { setAccountAddMetadata: mockSetAccountAddMetadata() },
    reducers: { storageLoadAccounts: mockReducer() },
});
jest.spyOn(TrezorConnect, 'cipherKeyValue').mockImplementation(() =>
    Promise.resolve({
        success: true,
        payload: {
            value: '20c8bf0701213cdcf4c2f56fd0096c1772322d42fb9c4d0ddf6bb122d713d2f3',
        } as any, // typings expect bundle response
    }),
);

// use real package
jest.unmock('dropbox');
// use fetch mock (used in Dropbox constructor, requesting to https://api.dropboxapi.com/)
jest.spyOn(global, 'fetch').mockImplementation(() => Promise.resolve<any>({}));

/**
 * Hack: DropboxProvider calls `window.fetch....`
 */
const globalContext = globalThis as typeof globalThis & { window?: typeof globalThis };
if (!globalContext.window) {
    globalContext.window = globalThis as any;
}

interface InitialState {
    metadata?: MetadataState;
    device: any;
    accounts: any[];
    suiteSettings?: {
        debug?: Partial<SuiteSettingsState['debug']>;
    };
}

const getInitialState = (state?: InitialState): MetadataRootState => {
    const metadata = state ? state.metadata : undefined;
    const suiteSettings = state?.suiteSettings ?? {};

    const device = state
        ? state.device
        : {
              state: { staticSessionId: '1stTestnetAddress@device_id:0' },
              connected: true,
              metadata: { status: 'disabled' },
          };
    const accounts = state ? state.accounts || [] : [];
    const debug = { ...suiteSettingsInitialState.debug, ...suiteSettings.debug };
    const initAction: any = { type: '@storage/load', payload: { metadata } };

    return {
        metadata: metadataReducer(metadata, initAction),
        device: {
            devices: device ? [device] : [],
            selectedDevice: device,
            persistentDeviceData: [],
            buttonRequestsByPath: {},
            isConnectionModalOpen: false,
        },
        suiteLifecycle: suiteLifecycleInitialState,
        suiteSettings: {
            ...suiteSettingsInitialState,
            ...suiteSettings,
            debug, // debug settings are needed for OAuth API
        },
        wallet: {
            accounts,
            selectedAccount: {
                account: accounts[0],
            },
            settings: initialWalletSettingsState,
        },
        router: {
            app: 'fo',
        },
    } as MetadataRootState;
};

// hack: to prevent dependency on @suite/modal
type OpenUserContextAction = {
    type: '@modal/open-user-context';
    payload: { type: string; decision: { resolve: (value: boolean) => void } };
};

const isOpenUserContextAction = (action: { type: string }): action is OpenUserContextAction =>
    action.type === '@modal/open-user-context';

type TestDeps = metadataLabelingActions.InitMetadataDeps &
    metadataProviderActions.ConnectProviderDeps;

const initStore = (state: MetadataRootState) => {
    const { store } = createTestCompositionRoot<TestDeps, MetadataRootState>({
        reducer: (s = state, action: any): MetadataRootState => {
            // the reducer may also receive the empty PreloadedState ({}), fall back to the initial state
            const current = { ...state, ...s };

            return { ...current, metadata: metadataReducer(current.metadata, action) };
        },
        preloadedState: state,
        serializableCheck: {
            ignoredActions: ['@modal/open-user-context'],
        },
        services: () => ({
            analytics: mockDesktopAnalytics(),
            desktopApi: createMockDeps<TestDeps['services']['desktopApi']>({
                available: false,
                getHttpReceiverAddress: null,
                once: null,
                removeAllListeners: null,
                metadataGetFiles: null,
                metadataRead: null,
                metadataWrite: null,
            }),
        }),
    }).services;
    store.subscribe(async () => {
        const actions = store.getActions();
        const action = actions[actions.length - 1];
        if (!action) return;

        if (isOpenUserContextAction(action)) {
            // automatically resolve modal decision
            switch (action.payload.type) {
                case 'metadata-provider':
                    await store.dispatch(
                        metadataProviderActions.connectProviderThunk({ type: 'dropbox' }),
                    );
                    action.payload.decision.resolve(true);
                    break;
                default:
                    action.payload.decision.resolve(true);
            }
        }

        const { metadata, device, wallet } = store.getState();
        store.getState().metadata = metadataReducer(metadata, action);
        store.getState().wallet.accounts = accountsReducer(wallet.accounts, action);
        store.getState().device = deviceReducer(device, action) as any;
    });

    return store;
};

describe('Metadata Actions', () => {
    beforeAll(() => {
        jest.mock('./providers/DropboxProvider');
        DropboxProvider.prototype.connect = () =>
            Promise.resolve({ success: true, payload: undefined });
        DropboxProvider.prototype.getProviderDetails = () =>
            Promise.resolve({
                success: true,
                payload: {
                    type: 'dropbox',
                    isCloud: true,
                    tokens: {
                        refreshToken: 'token',
                    },
                    user: 'power-user',
                    clientId: 'meow',
                },
            });

        // eslint-disable-next-line require-await
        DropboxProvider.prototype.getFileContent = async (filename: string) => {
            if (filename === '828652b66f2e6f919fbb7fe4c9609d4891ed531c6fac4c28441e53ebe577ac85') {
                const file = fs.readFileSync(
                    path.resolve(
                        __dirname,
                        './__fixtures__/828652b66f2e6f919fbb7fe4c9609d4891ed531c6fac4c28441e53ebe577ac85.mtdt',
                    ),
                );

                return { success: true, payload: file };
            }

            return { success: true, payload: undefined };
        };
        DropboxProvider.prototype.getFilesList = () =>
            Promise.resolve({ success: true, payload: [] });
        DropboxProvider.prototype.setFileContent = () =>
            Promise.resolve({
                success: true,
                payload: undefined,
            });
    });

    fixtures.setDeviceMetadataKey.forEach(f => {
        it(`setDeviceMetadataKey - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataLabelingActions.setDeviceMetadataKeyThunk(...f.params));
            if (!f.result) {
                expect(store.getActions().length).toEqual(0);
            } else {
                expect(store.getActions()).toMatchObject(f.result);
            }
        });
    });

    fixtures.setAccountMetadataKey.forEach(f => {
        it(`setAccountMetadataKey - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            const account = await store.dispatch(
                metadataLabelingActions.setAccountMetadataKeyThunk(...f.params),
            );
            expect(account).toMatchObject(f.result);
        });
    });

    fixtures.addDeviceMetadata.forEach(f => {
        it(`addDeviceMetadata - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataLabelingActions.addDeviceMetadataThunk(...f.params));
            if (!f.result) {
                expect(store.getActions().length).toEqual(0);
            }
        });
    });

    fixtures.addAccountMetadata.forEach(f => {
        it(`addAccountMetadata - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataLabelingActions.addAccountMetadataThunk(...f.params));

            const result = store.getActions();
            if (!f.result) {
                expect(result.length).toEqual(0);
            } else {
                expect(result).toEqual(f.result);
            }
        });
    });

    fixtures.connectProvider.forEach(f => {
        it(`connectProvider - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataProviderActions.connectProviderThunk(...f.params));

            if (!f.result) {
                expect(store.getActions().length).toEqual(0);
            } else {
                expect(store.getActions()).toEqual(f.result);
            }
        });
    });

    fixtures.addMetadata.forEach(f => {
        it(`add metadata - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));

            await store.dispatch(metadataLabelingActions.addMetadataThunk(...f.params));

            if (!f.result) {
                expect(store.getActions().length).toEqual(0);
            } else {
                expect(store.getActions()).toEqual(expect.arrayContaining(f.result));
            }
        });
    });

    fixtures.enableMetadata.forEach(f => {
        it(`enableMetadata - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataActions.enableMetadata());
            if (!f.result) {
                expect(store.getActions().length).toEqual(0);
            } else {
                expect(store.getActions()).toMatchObject(f.result);
            }
        });
    });

    fixtures.disableMetadata.forEach(f => {
        it(`disableMetadata - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataThunks.disableMetadata());
            if (!f.result) {
                expect(store.getActions().length).toEqual(0);
            } else {
                expect(store.getActions()).toMatchObject(f.result);
            }
        });
    });

    fixtures.init.forEach(f => {
        it(`initMetadata - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataLabelingActions.initThunk(...f.params));
            if (!f.result) {
                expect(store.getActions().length).toEqual(0);
            } else {
                expect(store.getActions()).toMatchObject(f.result);
            }
        });
    });

    fixtures.disposeMetadata.forEach(f => {
        it(`disposeMetadata - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataThunks.disposeMetadataThunk(...f.params));
            if (f.result) {
                expect(store.getState()).toMatchObject(f.result);
            }
        });
    });

    fixtures.disposeMetadataKeys.forEach(f => {
        it(`disposeMetadataKeys - ${f.description}`, async () => {
            const store = initStore(getInitialState(f.initialState));
            await store.dispatch(metadataThunks.disposeMetadataKeysThunk(...f.params));
            if (f.result) {
                expect(store.getState()).toMatchObject(f.result);
            }
        });
    });

    it('disposeMetadataKeys - dispatches every account without its encryption keys', async () => {
        const account = {
            deviceState: '1stTestnetAddress@device_id:0',
            key: 'account-key',
            metadata: { key: 'xpub', 1: { fileName: 'foo', aesKey: 'bar' } },
        };
        const store = initStore(
            getInitialState({
                device: { state: { staticSessionId: '1stTestnetAddress@device_id:0' } },
                accounts: [account],
            }),
        );

        await store.dispatch(metadataThunks.disposeMetadataKeysThunk());

        const disposedAccounts = store
            .getActions()
            .filter(metadataActions.setAccountAdd.match)
            .map(action => action.payload);
        expect(disposedAccounts).toEqual([{ ...account, metadata: { key: 'xpub' } }]);
        // The account held by the previous state keeps its keys.
        expect(account.metadata[1]).toEqual({ fileName: 'foo', aesKey: 'bar' });
    });

    it('marks wallet as migrated after legacy labeling migration succeeds', () => {
        const walletDescriptor = asWalletDescriptor('wallet-descriptor');
        const store = initStore(getInitialState());

        store.dispatch(metadataActions.setLegacyLabelsMigrationForWallet(walletDescriptor));

        expect(store.getState().metadata.hasLegacyLabelsMigrated).toEqual({
            [walletDescriptor]: true,
        });
    });

    it('removes wallet migration flag after wallet is forgotten', () => {
        const forgottenWalletDescriptor = asWalletDescriptor('1stTestnetAddress');
        const otherWalletDescriptor = asWalletDescriptor('other-wallet');
        const store = initStore(getInitialState());

        store.dispatch(
            metadataActions.setLegacyLabelsMigrationForWallet(forgottenWalletDescriptor),
        );
        store.dispatch(metadataActions.setLegacyLabelsMigrationForWallet(otherWalletDescriptor));
        const { selectedDevice } = store.getState().device;
        if (!selectedDevice) throw new Error('Expected a selected device in the fixture.');

        store.dispatch(deviceActions.forgetDevice({ device: selectedDevice }));

        expect(store.getState().metadata.hasLegacyLabelsMigrated).toEqual({
            [otherWalletDescriptor]: true,
        });
    });
});

describe('saving labels while their file is not loaded', () => {
    const staticSessionId = '1stTestnetAddress@device_id:0';
    const aesKey = '9bc3736f0b45cd681854a724b5bba67b9da1e50bc9983fd2dd56e53e74b75480';
    const accountKeys = { fileName: 'account.mtdt', aesKey };
    const walletKeys = { fileName: 'wallet.mtdt', aesKey, key: '' };
    const storedLabels = {
        accountLabel: 'Stored account',
        outputLabels: { txid: { 0: 'Stored output' } },
        addressLabels: { stored: 'Stored address' },
    };

    const setup = async (files: Record<string, Buffer> = {}) => {
        const provider = new InMemoryTestProvider();
        await Promise.all(
            Object.entries(files).map(([name, content]) => provider.setFileContent(name, content)),
        );
        metadataProviderActions.providerInstance.labels = provider;

        const { type, clientId, isCloud } = provider;
        const { dispatch } = initStore(
            getInitialState({
                metadata: {
                    enabled: true,
                    initiating: false,
                    hasLegacyLabelsMigrated: {},
                    selectedProvider: { labels: clientId, passwords: '' },
                    providers: [{ type, clientId, isCloud, data: {}, tokens: {}, user: '' }],
                },
                device: { state: { staticSessionId }, metadata: { 1: walletKeys } },
                accounts: [
                    { key: 'account', deviceState: staticSessionId, metadata: { 1: accountKeys } },
                ],
            }),
        );

        return {
            provider,
            reconnect: async (newStorage: InMemoryTestProvider) => {
                await dispatch(
                    metadataProviderActions.disconnectProviderThunk({
                        clientId,
                        dataType: 'labels',
                    }),
                );
                await dispatch(metadataProviderActions.connectProviderThunk({ type }));
                metadataProviderActions.providerInstance.labels = newStorage;
            },
            load: () => dispatch(metadataLabelingActions.fetchAndSaveMetadataThunk()),
            saveAddressLabel: (address: string, value = `New ${address}`) =>
                dispatch(
                    metadataLabelingActions.addAccountMetadataThunk({
                        type: 'addressLabel',
                        entityKey: 'account',
                        defaultValue: address,
                        value,
                        accountDescriptor: 'xpub',
                        networkSymbol: 'btc',
                    }),
                ),
            saveWalletLabel: () =>
                dispatch(
                    metadataLabelingActions.addDeviceMetadataThunk({
                        type: 'walletLabel',
                        entityKey: staticSessionId,
                        value: 'New wallet',
                    }),
                ),
            readFile: async (name: string) => (await provider.getFileContent(name)).payload,
        };
    };

    const setupStoredLabels = async () =>
        setup({ [accountKeys.fileName]: await metadataUtils.encrypt(storedLabels, aesKey) });

    const pauseFirstRead = async (provider: InMemoryTestProvider) => {
        const content = await provider.getFileContent(accountKeys.fileName);
        const started = createDeferred();
        const release = createDeferred();
        jest.spyOn(provider, 'getFileContent').mockImplementationOnce(async () => {
            started.resolve();
            await release.promise;

            return content;
        });

        return { started: started.promise, release: release.resolve };
    };

    const mockConnectionError = (provider: InMemoryTestProvider) =>
        jest
            .spyOn(provider, 'getFileContent')
            .mockResolvedValue(provider.error('CONNECTIVITY_ERROR', 'offline') as never);

    afterEach(() => {
        metadataProviderActions.providerInstance.labels = undefined;
    });

    it('keeps the stored labels after loading them failed', async () => {
        const { provider, load, saveAddressLabel, readFile } = await setupStoredLabels();
        const connectionError = mockConnectionError(provider);
        await load();
        connectionError.mockRestore();

        await saveAddressLabel('a');

        expect(metadataUtils.decrypt(await readFile(accountKeys.fileName), aesKey)).toMatchObject({
            ...storedLabels,
            addressLabels: { stored: 'Stored address', a: 'New a' },
        });
    });

    it('keeps every label when more of them are saved while loading is running', async () => {
        const { provider, load, saveAddressLabel, readFile } = await setupStoredLabels();
        const contentBeforeSaving = await provider.getFileContent(accountKeys.fileName);
        const slowRead = createDeferred<typeof contentBeforeSaving>();
        const getFileContent = jest
            .spyOn(provider, 'getFileContent')
            .mockReturnValueOnce(slowRead.promise);

        const loading = load();
        await new Promise(resolve => setTimeout(resolve));
        expect(getFileContent).toHaveBeenCalledWith(accountKeys.fileName);
        await Promise.all([saveAddressLabel('a'), saveAddressLabel('b')]);
        slowRead.resolve(contentBeforeSaving);
        await loading;
        await saveAddressLabel('c');

        expect(metadataUtils.decrypt(await readFile(accountKeys.fileName), aesKey)).toMatchObject({
            ...storedLabels,
            addressLabels: { stored: 'Stored address', a: 'New a', b: 'New b', c: 'New c' },
        });
    });

    it('saves nothing when the file cannot be read', async () => {
        const { provider, saveAddressLabel, saveWalletLabel } = await setupStoredLabels();
        mockConnectionError(provider);
        const setFileContent = jest.spyOn(provider, 'setFileContent');

        const results = [await saveAddressLabel('a'), await saveWalletLabel()];

        expect(results).toMatchObject([
            { success: false, code: 'CONNECTIVITY_ERROR' },
            { success: false, code: 'CONNECTIVITY_ERROR' },
        ]);
        expect(setFileContent).not.toHaveBeenCalled();
    });

    it('does not overwrite files that cannot be decrypted', async () => {
        const unreadable = Buffer.from('content encrypted by a different key');
        const { saveAddressLabel, saveWalletLabel, readFile } = await setup({
            [accountKeys.fileName]: unreadable,
            [walletKeys.fileName]: unreadable,
        });

        const results = [await saveAddressLabel('a'), await saveWalletLabel()];

        expect(results).toMatchObject([{ success: false }, { success: false }]);
        expect(await readFile(accountKeys.fileName)).toEqual(unreadable);
        expect(await readFile(walletKeys.fileName)).toEqual(unreadable);
    });

    it('creates files that do not exist yet', async () => {
        const { saveAddressLabel, saveWalletLabel, readFile } = await setup();

        await Promise.all([saveAddressLabel('a'), saveAddressLabel('b'), saveWalletLabel()]);

        expect(metadataUtils.decrypt(await readFile(accountKeys.fileName), aesKey)).toMatchObject({
            addressLabels: { a: 'New a', b: 'New b' },
        });
        expect(metadataUtils.decrypt(await readFile(walletKeys.fileName), aesKey)).toMatchObject({
            walletLabel: 'New wallet',
        });
    });

    it('keeps the first edit when two refreshes straddle the upload', async () => {
        const { provider, load, saveAddressLabel, readFile } = await setupStoredLabels();
        await load();
        const started = createDeferred();
        const release = createDeferred();
        const { setFileContent } = provider;
        jest.spyOn(provider, 'setFileContent').mockImplementationOnce(async (...params) => {
            started.resolve();
            await release.promise;

            return setFileContent.apply(provider, params);
        });

        const saving = saveAddressLabel('a');
        await started.promise;
        const { getFileContent } = provider;
        let reads = 0;
        jest.spyOn(provider, 'getFileContent').mockImplementation(async name => {
            if (name === accountKeys.fileName && ++reads === 2) await saving;

            return getFileContent.call(provider, name);
        });

        const beforeUpload = load();
        const afterUpload = load();
        await beforeUpload;
        release.resolve();
        await Promise.all([saving, afterUpload]);
        await saveAddressLabel('b');

        expect(metadataUtils.decrypt(await readFile(accountKeys.fileName), aesKey)).toMatchObject({
            ...storedLabels,
            addressLabels: { stored: 'Stored address', a: 'New a', b: 'New b' },
        });
    });

    it('keeps the last edit to the same label when the first read is slow', async () => {
        const { provider, saveAddressLabel, readFile } = await setupStoredLabels();
        const read = await pauseFirstRead(provider);
        const first = saveAddressLabel('a', 'First');
        await read.started;
        const last = saveAddressLabel('a', 'Last');
        read.release();
        await Promise.all([first, last]);

        expect(
            metadataUtils.decrypt(await readFile(accountKeys.fileName), aesKey).addressLabels,
        ).toEqual({ stored: 'Stored address', a: 'Last' });
    });

    it('discards a pending edit when another storage connects with the same client ID', async () => {
        const { provider, reconnect, saveAddressLabel } = await setupStoredLabels();
        const other = new InMemoryTestProvider();
        const otherLabels = { outputLabels: {}, addressLabels: { other: 'Other storage' } };
        await other.setFileContent(
            accountKeys.fileName,
            await metadataUtils.encrypt(otherLabels, aesKey),
        );
        const write = jest.spyOn(other, 'setFileContent');
        const read = await pauseFirstRead(provider);
        const saving = saveAddressLabel('a');
        await read.started;
        await reconnect(other);
        read.release();
        const result = await saving;
        expect(write).not.toHaveBeenCalled();
        expect(result.success).toBe(false);
        await saveAddressLabel('b');

        const { payload } = await other.getFileContent(accountKeys.fileName);
        expect(metadataUtils.decrypt(payload, aesKey).addressLabels).toEqual({
            other: 'Other storage',
            b: 'New b',
        });
    });
});
