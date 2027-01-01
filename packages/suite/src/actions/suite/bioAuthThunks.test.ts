import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { bioAuthActions } from './bioAuthActions';
import { initBioAuthThunk } from './bioAuthThunks';

const flushPromises = () => new Promise(resolve => setTimeout(resolve, 0));

describe('initBioAuthThunk', () => {
    it('keeps the app locked when the validation status cannot be read', async () => {
        const extra = {
            services: {
                desktopApi: {
                    getBioAuthSettings: jest.fn(() => Promise.resolve({ enabled: true })),
                    on: jest.fn(),
                    getBioAuthStatus: jest.fn(() => Promise.reject(new Error('module disposed'))),
                    isBioAuthAvailable: jest.fn(() => Promise.resolve(true)),
                },
            },
        };
        const { actions, dispatch } = createMockDispatch({ getState: () => ({}), extra });

        dispatch(initBioAuthThunk());
        await flushPromises();

        expect(actions).toContainEqual(bioAuthActions.setIsBioAuthValidationRequired(true));
    });
});
