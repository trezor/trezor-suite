import { type Dispatch } from 'redux';

import { type AnalyticsDep, type EventInstance, events } from '@suite-common/analytics';
import { type ToastPayload, notificationsActions } from '@suite-common/toast-notifications';
import {
    type SignVerifyError,
    type SignVerifyReporter,
} from '@trezor/network-module-suite-common-types';
import { exhaustive } from '@trezor/type-utils';

import { getErrorMessage, getFailureAttributes } from './signVerifyFailure';

export type SignVerifyReporterDeps = AnalyticsDep & {
    dispatch: Dispatch;
};

const getVerifyErrorToast = (error: SignVerifyError): ToastPayload => {
    switch (error.type) {
        // Backing out on the device says nothing about the signature. Still say so: the prompt
        // disappearing with the form untouched leaves no other sign the check was dropped.
        case 'DeviceCancelled':
            return { type: 'verify-message-cancelled' };
        case 'DeviceError':
            return { type: 'verify-message-error', error: getErrorMessage(error) };
        default:
            return exhaustive(error);
    }
};

export const createSignVerifyReporter = (deps: SignVerifyReporterDeps): SignVerifyReporter => ({
    reportSign: ({ networkSymbol, hex, signatureFormat }, result) => {
        // The event documents only these values; any other format stays out of it.
        const formatAttributes: Pick<
            EventInstance<typeof events.coinSignMessageEvent>['payload'],
            'signatureFormat'
        > =
            signatureFormat === 'trezor' || signatureFormat === 'electrum'
                ? { signatureFormat }
                : {};

        if (!result.success) {
            deps.analytics.report({
                type: events.coinSignMessageEvent.name,
                payload: {
                    ...getFailureAttributes(result.error),
                    symbol: networkSymbol,
                    hex,
                    ...formatAttributes,
                },
            });
            deps.dispatch(
                notificationsActions.addToast({
                    type: 'sign-message-error',
                    error: getErrorMessage(result.error),
                }),
            );

            return;
        }

        deps.analytics.report({
            type: events.coinSignMessageEvent.name,
            payload: { status: 'success', symbol: networkSymbol, hex, ...formatAttributes },
        });
        deps.dispatch(notificationsActions.addToast({ type: 'sign-message-success' }));
    },

    reportVerify: ({ networkSymbol, hex }, result) => {
        if (!result.success) {
            deps.analytics.report({
                type: events.coinVerifyMessageEvent.name,
                payload: { ...getFailureAttributes(result.error), symbol: networkSymbol, hex },
            });
            deps.dispatch(notificationsActions.addToast(getVerifyErrorToast(result.error)));

            return;
        }

        deps.analytics.report({
            type: events.coinVerifyMessageEvent.name,
            payload: { status: 'success', symbol: networkSymbol, hex },
        });
        deps.dispatch(notificationsActions.addToast({ type: 'verify-message-success' }));
    },
});
