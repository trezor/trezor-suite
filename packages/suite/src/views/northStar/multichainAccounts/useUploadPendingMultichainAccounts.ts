import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { selectMultichainAccountsToUpload } from './multichainAccountPreferences';
import { saveMultichainAccountThunk } from './multichainAccountThunks';

const attempted = new Set<string>();

/**
 * Brings Suite Sync up to date once it can be written to: with choices made while it was off or
 * out of reach, and with accounts set up before it was turned on.
 */
export const useUploadPendingMultichainAccounts = () => {
    const toUpload = useSelector(selectMultichainAccountsToUpload);
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        toUpload.forEach(preferences => {
            const attemptKey = `${preferences.deviceState}/${preferences.index}`;

            // One try per record while the app runs: a write that keeps failing must not loop.
            if (attempted.has(attemptKey)) {
                return;
            }

            attempted.add(attemptKey);
            dispatch(saveMultichainAccountThunk({ preferences }));
        });
    }, [dispatch, toUpload]);
};
