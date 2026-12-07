import { events } from '@suite-common/analytics';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import {
    type EthereumGetCurrentNonceThunkState,
    type PrepareEthereumStakingContextState,
    SIGNING_CANCELLED,
    type SendRootState,
    type SignTransactionError,
    WALLET_SDK_SOURCE_MOBILE,
    buildEthereumStakingSignTransaction,
    ethereumGetCurrentNonceThunk,
    isEarnSigningCancelled,
    prepareEthereumStakingContext,
    selectIsSendReviewCancelled,
    selectSendReviewRevision,
    sendFormActions,
    verifyEthereumStakingLiveStateForSign,
} from '@suite-common/wallet-core';
import {
    type AccountKey,
    type BaseStakeType,
    type PrecomposedTransactionFinal,
} from '@suite-common/wallet-types';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import TrezorConnect from '@trezor/connect';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { EARN_MODULE_PREFIX } from '../../constants';
import { type SignStakeTransactionRejectValue } from '../../types';

const LOG_PREFIX = 'signEthereumStakingTransactionThunk';

export type SignEthereumStakingTransactionThunkState = PrepareEthereumStakingContextState &
    DeviceRootState &
    SendRootState &
    // The nonce thunk is dispatched inside the requestPrioritizedDeviceAccess callback,
    // which the rule does not follow.
    // eslint-disable-next-line local-rules/no-unused-intersection-members
    EthereumGetCurrentNonceThunkState;

export type SignEthereumStakingTransactionThunkDeps = WithServices<NativeAnalyticsDep>;

export const signEthereumStakingTransactionThunk = createThunk<
    void,
    {
        accountKey: AccountKey;
        stakeType: BaseStakeType;
        precomposedTransaction: PrecomposedTransactionFinal;
    },
    {
        rejectValue: SignStakeTransactionRejectValue;
        state: SignEthereumStakingTransactionThunkState;
        extra: SignEthereumStakingTransactionThunkDeps;
    }
>(
    `${EARN_MODULE_PREFIX}/${LOG_PREFIX}`,
    async ({ accountKey, stakeType, precomposedTransaction }, thunkApi) => {
        const { dispatch, getState, rejectWithValue, extra } = thunkApi;

        try {
            const prepared = prepareEthereumStakingContext(getState(), {
                accountKey,
                stakeType,
                precomposedTransaction,
                source: WALLET_SDK_SOURCE_MOBILE,
            });
            if (!prepared.ok) return rejectWithValue(prepared.error);

            const { account, variant, formState } = prepared.context;

            const reviewRevision = selectSendReviewRevision(getState());
            const isCancelled = () => selectIsSendReviewCancelled(getState(), reviewRevision);
            const rejectCancellation = (error: SignTransactionError = SIGNING_CANCELLED) => {
                extra.services.analytics.report({
                    type: events.transactionCancelEvent.name,
                    payload: { txType: 'stake', networkSymbol: account.symbol, stage: 'signing' },
                });

                return rejectWithValue(error);
            };

            const liveState = await verifyEthereumStakingLiveStateForSign({
                stakeType,
                account,
                calldata: variant.calldata,
            });
            if (isCancelled()) return rejectCancellation();
            if (!liveState.isValid) {
                return rejectWithValue(liveState.error);
            }

            dispatch(
                sendFormActions.storePrecomposedTransaction({
                    formState,
                    precomposedTransaction,
                    accountKey,
                }),
            );

            const deviceAccessResponse = await requestPrioritizedDeviceAccess(async () => {
                const device = selectSelectedDevice(getState());

                const { nonce } = await dispatch(
                    ethereumGetCurrentNonceThunk({
                        selectedAccount: account,
                        fetchConfirmedNonce: true,
                    }),
                ).unwrap();

                if (isCancelled()) return null;

                return TrezorConnect.ethereumSignTransaction({
                    device: device
                        ? {
                              path: device.path,
                              instance: device.instance,
                              state: device.state,
                              useEmptyPassphrase: device.useEmptyPassphrase,
                          }
                        : undefined,
                    path: account.path,
                    transaction: buildEthereumStakingSignTransaction(
                        prepared.context,
                        String(nonce),
                    ),
                });
            });

            if (!deviceAccessResponse.success) {
                const message = `Prioritized device access or ${stakeType} preparation failed.`;
                console.error(`${LOG_PREFIX}: ${message}`);

                return rejectWithValue({ error: 'sign-transaction-failed', message });
            }

            const signResponse = deviceAccessResponse.payload;

            if (!signResponse || isCancelled()) return rejectCancellation();

            if (!signResponse.success) {
                const error: SignTransactionError = {
                    error: 'sign-transaction-failed',
                    errorCode: signResponse.error.code,
                    message: signResponse.error.message,
                };
                if (isEarnSigningCancelled(signResponse.error)) return rejectCancellation(error);

                console.error(`${LOG_PREFIX}: Sign transaction failed: ${signResponse.error.code}`);

                return rejectWithValue(error);
            }

            const { serializedTx } = signResponse.payload;

            dispatch(
                sendFormActions.storeSignedTransaction({
                    serializedTx: { tx: serializedTx, symbol: account.symbol },
                }),
            );
        } catch (error) {
            console.error(`${LOG_PREFIX}: Unexpected error: ${error}`);

            return rejectWithValue(undefined);
        }
    },
);
