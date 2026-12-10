import { createTestCompositionRoot } from '@suite-common/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { notificationsActions } from './notificationsActions';
import { createNotificationsReducer } from './notificationsReducer';
import { selectNotifications } from './notificationsSelectors';
import { removeAccountEventsThunk } from './notificationsThunks';
import { type NotificationsRootState, type NotificationsState } from './types';

const btcSymbol = asNetworkSymbol('btc');

const { reducer: notificationsReducer } = createNotificationsReducer();

interface InitStoreArgs {
    preloadedState?: NotificationsRootState;
}

const initStore = ({ preloadedState }: InitStoreArgs = {}) =>
    createTestCompositionRoot<void, NotificationsRootState>({
        reducer: { notifications: notificationsReducer },
        preloadedState,
    }).services.store;

const mockedNotifications: NotificationsState = [
    {
        context: 'toast',
        id: 1,
        device: undefined,
        seen: false,
        type: 'qr-incorrect-address',
    },
    {
        context: 'toast',
        id: 2,
        device: undefined,
        seen: false,
        type: 'copy-to-clipboard',
    },
    {
        context: 'toast',
        id: 3,
        device: undefined,
        seen: false,
        type: 'tx-sent',
        amount: '0',
        descriptor: 'xpub',
        symbol: btcSymbol,
        txid: 'abcd',
    },
];

describe('Notifications Actions', () => {
    it('add notifications', () => {
        const store = initStore();
        store.dispatch(
            notificationsActions.addToast({
                type: 'tx-sent',
                amount: '0',
                descriptor: 'xpub',
                symbol: btcSymbol,
                txid: 'abcd',
            }),
        );
        expect(store.getState().notifications.length).toEqual(1);
        store.dispatch(notificationsActions.addToast({ type: 'copy-to-clipboard' }));
        expect(store.getState().notifications.length).toEqual(2);
    });

    it('does not add the same transaction event more than once', () => {
        const store = initStore();
        const transaction = {
            type: 'tx-confirmed' as const,
            amount: '99.4',
            descriptor: 'xpub',
            symbol: btcSymbol,
            txid: 'abcd',
        };

        store.dispatch(notificationsActions.addEvent(transaction));
        store.dispatch(notificationsActions.addEvent(transaction));

        expect(store.getState().notifications).toHaveLength(1);
    });

    it('keeps received and confirmed events for the same transaction', () => {
        const store = initStore();
        const transaction = {
            amount: '99.4',
            descriptor: 'xpub',
            symbol: btcSymbol,
            txid: 'abcd',
        };

        store.dispatch(notificationsActions.addEvent({ type: 'tx-received', ...transaction }));
        store.dispatch(notificationsActions.addEvent({ type: 'tx-confirmed', ...transaction }));

        expect(store.getState().notifications).toHaveLength(2);
    });

    it('close notification by id', () => {
        const store = initStore({
            preloadedState: {
                notifications: mockedNotifications,
            },
        });
        store.dispatch(notificationsActions.close(1));
        store.dispatch(notificationsActions.close(10)); // does not exists

        expect(selectNotifications(store.getState()).filter(n => !n.closed).length).toEqual(2);
        expect(selectNotifications(store.getState()).filter(n => n.closed).length).toEqual(1);
    });

    it('reset all notifications to unseen', () => {
        const store = initStore({ preloadedState: { notifications: mockedNotifications } });

        selectNotifications(store.getState()).forEach(n => expect(n.seen).toEqual(false));

        store.dispatch(notificationsActions.resetUnseen());

        selectNotifications(store.getState()).forEach(n => expect(n.seen).toEqual(true));
    });

    it('reset specific notification to unseen', () => {
        const store = initStore({ preloadedState: { notifications: mockedNotifications } });

        expect(selectNotifications(store.getState())[0]).toHaveProperty('seen', false);
        expect(selectNotifications(store.getState())[1]).toHaveProperty('seen', false);

        const firstNotification = selectNotifications(store.getState())[0];
        if (!firstNotification) throw new Error('Expected notification');
        const notificationsToResetUnseen = [firstNotification];
        store.dispatch(notificationsActions.resetUnseen(notificationsToResetUnseen));

        expect(selectNotifications(store.getState())[0]).toHaveProperty('seen', true);
        expect(selectNotifications(store.getState())[1]).toHaveProperty('seen', false);
    });

    it('remove specific notification', () => {
        const store = initStore({ preloadedState: { notifications: mockedNotifications } });

        const firstMocked = mockedNotifications[0];
        if (!firstMocked) throw new Error('Expected notification');
        store.dispatch(notificationsActions.remove(firstMocked));

        const secondMocked = mockedNotifications[1];
        const thirdMocked = mockedNotifications[2];
        if (!secondMocked || !thirdMocked) throw new Error('Expected notifications');

        expect(selectNotifications(store.getState())).toHaveLength(2);
        expect(selectNotifications(store.getState())[0]).toMatchObject(secondMocked);
        expect(selectNotifications(store.getState())[1]).toMatchObject(thirdMocked);
    });

    it('remove multiple specific notifications', () => {
        const store = initStore({ preloadedState: { notifications: mockedNotifications } });

        const firstToRemove = mockedNotifications[0];
        const secondToRemove = mockedNotifications[1];
        const thirdMocked = mockedNotifications[2];
        if (!firstToRemove || !secondToRemove || !thirdMocked)
            throw new Error('Expected notifications');

        const notificationsToRemove = [firstToRemove, secondToRemove];
        store.dispatch(notificationsActions.remove(notificationsToRemove));

        expect(selectNotifications(store.getState())).toHaveLength(1);
        expect(selectNotifications(store.getState())[0]).toMatchObject(thirdMocked);
    });

    it('removeAccountEvents', async () => {
        const store = initStore({
            preloadedState: {
                notifications: [
                    {
                        id: 1,
                        context: 'toast',
                        type: 'tx-sent',
                        amount: '0',
                        descriptor: 'xpub',
                        symbol: btcSymbol,
                        txid: '1',
                    },
                    {
                        id: 2,
                        context: 'event',
                        type: 'tx-confirmed',
                        amount: '0',
                        descriptor: 'xpub',
                        symbol: btcSymbol,
                        txid: '2',
                    },
                    {
                        id: 3,
                        context: 'event',
                        type: 'tx-received',
                        amount: '0',
                        descriptor: 'xpub',
                        symbol: btcSymbol,
                        txid: '3',
                    },
                    {
                        id: 4,
                        context: 'toast',
                        type: 'backup-success',
                    },
                ],
            },
        });
        await store.dispatch(removeAccountEventsThunk('xpub'));
        expect(store.getState().notifications.length).toEqual(1);
    });
});
