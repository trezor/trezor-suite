import { configureStore, createSlice } from '@reduxjs/toolkit';
import { persistStore } from 'redux-persist';

import { createMMKVStorageMock } from './mmkvStorage.mock';
import { preparePersistReducer } from './typedPersistReducer';

const counterSlice = createSlice({
    name: 'counter',
    initialState: { value: 0 },
    reducers: {
        increment: state => {
            state.value += 1;
        },
    },
});

const setup = async () => {
    const storage = createMMKVStorageMock();
    const store = configureStore({
        reducer: preparePersistReducer({
            reducer: counterSlice.reducer,
            persistedKeys: ['value'],
            key: 'counter',
            version: 1,
            storage,
            throttle: 60_000,
        }),
        middleware: getDefaultMiddleware => getDefaultMiddleware({ serializableCheck: false }),
    });
    const persistor = await new Promise<ReturnType<typeof persistStore>>(resolve => {
        const createdPersistor = persistStore(store, null, () => resolve(createdPersistor));
    });
    jest.mocked(storage.setItem).mockClear();

    return { storage, store, persistor };
};

describe('preparePersistReducer', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('writes throttled changes on flush', async () => {
        const { storage, store, persistor } = await setup();

        store.dispatch(counterSlice.actions.increment());
        expect(storage.setItem).not.toHaveBeenCalled();

        await persistor.flush();
        expect(storage.setItem).toHaveBeenCalledWith(
            'persist:counter',
            expect.stringContaining('"value":"1"'),
        );
    });

    it('keeps the state reference on flush', async () => {
        const { store, persistor } = await setup();
        const stateBeforeFlush = store.getState();

        await persistor.flush();

        expect(store.getState()).toBe(stateBeforeFlush);
    });
});
