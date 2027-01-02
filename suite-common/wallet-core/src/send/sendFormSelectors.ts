import { G } from '@mobily/ts-belt';

import { type DeviceRootState, selectDeviceButtonRequestsByPath } from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetworkType } from '@suite-common/wallet-config';
import { type AccountKey, type FormState } from '@suite-common/wallet-types';
import { getSendFormDraftKey } from '@suite-common/wallet-utils';
import { type DeviceUniquePath } from '@trezor/connect';
import { type Output } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { PAYMENT_REQUEST_BUTTON_NAMES } from './sendFormConstants';
import { type SendFormDrafts, type SendRootState } from './sendFormReducer';

const createMemoizedSelector = createWeakMapSelector.withTypes<DeviceRootState>();

export const selectSendPrecomposedTx = (state: SendRootState) => state.wallet.send.precomposedTx;
export const selectSend = (state: SendRootState) => state.wallet.send;
export const selectSendFormAttemptId = (state: SendRootState) => state.wallet.send.attemptId;
export const selectIsSendFormSigning = (state: SendRootState) => !!state.wallet.send.isSigning;
export const selectSendSerializedTx = (state: SendRootState) => state.wallet.send.serializedTx;
export const selectSendSignedTx = (state: SendRootState) => state.wallet.send.signedTx;
export const selectSendFormDrafts = (state: SendRootState): SendFormDrafts =>
    state.wallet.send.drafts;
export const selectSendFormAccountKey = (state: SendRootState) => state.wallet.send.accountKey;
export const selectSendRaw = (state: SendRootState) => state.wallet.send.sendRaw;
export const selectPrecomposedSendForm = (state: SendRootState) =>
    state.wallet.send.precomposedForm;
export const selectResolvedEthereumNonce = (state: SendRootState) =>
    state.wallet.send.resolvedEthereumNonce;

export const selectSendFormDraftByKey = (
    state: SendRootState,
    accountKey?: AccountKey,
    tokenContract?: TokenAddress,
): FormState | null => {
    if (G.isUndefined(accountKey)) return null;

    return state.wallet.send.drafts[getSendFormDraftKey(accountKey, tokenContract)] ?? null;
};

export const selectSendFormDraftOutputsByAccountKey = (
    state: SendRootState,
    accountKey?: AccountKey,
    tokenContract?: TokenAddress,
): Output[] | null => {
    if (G.isUndefined(accountKey)) return null;

    const draft = selectSendFormDraftByKey(state, accountKey, tokenContract);

    return draft?.outputs ?? null;
};

export const selectSendFormButtonRequestCodes = createMemoizedSelector(
    [
        selectDeviceButtonRequestsByPath,
        (
            _state: DeviceRootState,
            _devicePath: DeviceUniquePath | undefined,
            symbol: NetworkSymbol,
        ) => symbol,
    ],
    (buttonRequests, symbol) => {
        const networkType = getNetworkType(symbol);

        const isCardano = networkType === 'cardano';
        const isEthereum = networkType === 'ethereum';
        const isStellar = networkType === 'stellar';

        return returnStableArrayIfEmpty(
            buttonRequests
                .filter(
                    ({ code, name }) =>
                        code === 'ButtonRequest_ConfirmOutput' ||
                        code === 'ButtonRequest_SignTx' ||
                        ((isCardano || isEthereum) && code === 'ButtonRequest_Other') ||
                        (code === 'ButtonRequest_Other' &&
                            name !== undefined &&
                            PAYMENT_REQUEST_BUTTON_NAMES.includes(name)) ||
                        // This is a special case for T1B1 devices (Stellar).
                        // See https://github.com/trezor/trezor-firmware/issues/5120
                        (isStellar &&
                            (code === 'ButtonRequest_Other' ||
                                code === 'ButtonRequest_ProtectCall')),
                )
                .map(({ code }) => code),
        );
    },
);

export const selectSendFormReviewButtonRequestsCount = (
    state: DeviceRootState,
    devicePath: DeviceUniquePath | undefined,
    symbol?: NetworkSymbol,
    decreaseOutputId?: number,
) => {
    if (symbol === undefined) return 0;

    const sendFormReviewRequest = selectSendFormButtonRequestCodes(state, devicePath, symbol);

    let count = sendFormReviewRequest.length;

    // While confirming decrease amount in RBF, 'ButtonRequest_ConfirmOutput' is called twice (confirm decrease address, confirm decrease amount).
    // Drop one from the count (without mutating the memoized array).
    if (
        G.isNumber(decreaseOutputId) &&
        sendFormReviewRequest.filter(code => code === 'ButtonRequest_ConfirmOutput').length > 1
    ) {
        count -= 1;
    }

    return count;
};

export const selectSendFormReviewLastButtonCode = (
    state: DeviceRootState,
    devicePath: DeviceUniquePath | undefined,
    symbol?: NetworkSymbol,
) => {
    if (symbol === undefined) return null;

    const sendFormReviewRequest = selectSendFormButtonRequestCodes(state, devicePath, symbol);

    // Return the last button request code from the filtered list
    return sendFormReviewRequest[sendFormReviewRequest.length - 1] ?? null;
};
