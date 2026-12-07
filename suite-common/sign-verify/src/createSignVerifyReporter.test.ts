import { events } from '@suite-common/analytics';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import {
    type SignReportParams,
    type SignVerifyError,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type Result, err, ok } from '@trezor/type-utils';

import { type SignVerifyReporterDeps, createSignVerifyReporter } from './createSignVerifyReporter';

const ADDRESS = 'ADDRESS';
const SIGNATURE = 'SIGNATURE';
const SYMBOL = asNetworkSymbol('btc');
const SIGNED_MESSAGE = { address: ADDRESS, signature: SIGNATURE };

const createDeps = () =>
    ({ analytics: mockAnalytics(), dispatch: jest.fn() }) satisfies SignVerifyReporterDeps;

type MockDeps = ReturnType<typeof createDeps>;

const dispatchedToastTypes = ({ dispatch }: MockDeps) =>
    dispatch.mock.calls
        .map(([action]) => action?.payload?.type)
        .filter((type): type is string => typeof type === 'string');

describe(createSignVerifyReporter.name, () => {
    describe('reportSign', () => {
        const reportSign = (
            deps: MockDeps,
            result: Result<unknown, SignVerifyError>,
            { hex = false, signatureFormat }: Partial<SignReportParams> = {},
        ) =>
            createSignVerifyReporter(deps).reportSign(
                { networkSymbol: SYMBOL, hex, signatureFormat },
                result,
            );

        it('reports which reading was used', () => {
            const deps = createDeps();
            reportSign(deps, ok(SIGNED_MESSAGE), { hex: true });

            expect(deps.analytics.report).toHaveBeenCalledWith(
                expect.objectContaining({ payload: expect.objectContaining({ hex: true }) }),
            );
        });

        it('reports a successful sign with the input format and the signature format', () => {
            const deps = createDeps();
            reportSign(deps, ok(SIGNED_MESSAGE), { hex: true, signatureFormat: 'electrum' });

            expect(deps.analytics.report).toHaveBeenCalledTimes(1);
            expect(deps.analytics.report).toHaveBeenCalledWith({
                type: events.coinSignMessageEvent.name,
                payload: {
                    status: 'success',
                    symbol: 'btc',
                    hex: true,
                    signatureFormat: 'electrum',
                },
            });
        });

        it('reports a failed sign with the error code', () => {
            const deps = createDeps();
            reportSign(
                deps,
                err(
                    connectErrorToSignVerifyError({
                        message: 'Signing failed',
                        code: 'Failure_DataError',
                    }),
                ),
                { signatureFormat: 'trezor' },
            );

            expect(deps.analytics.report).toHaveBeenCalledTimes(1);
            expect(deps.analytics.report).toHaveBeenCalledWith({
                type: events.coinSignMessageEvent.name,
                payload: {
                    status: 'error',
                    error: 'Failure_DataError',
                    symbol: 'btc',
                    hex: false,
                    signatureFormat: 'trezor',
                },
            });
        });

        it.each(['Method_Cancel', 'Failure_ActionCancelled'])(
            'reports a sign rejected with %s as cancelled',
            code => {
                const deps = createDeps();
                reportSign(deps, err(connectErrorToSignVerifyError({ message: 'Canceled', code })));

                expect(deps.analytics.report).toHaveBeenCalledTimes(1);
                expect(deps.analytics.report).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: events.coinSignMessageEvent.name,
                        payload: expect.objectContaining({
                            status: 'cancelled',
                            error: 'DeviceCancelled',
                        }),
                    }),
                );
            },
        );

        it('never reports the address or the signature', () => {
            const deps = createDeps();
            reportSign(deps, ok(SIGNED_MESSAGE));

            const reported = JSON.stringify(deps.analytics.report.mock.calls);

            expect(reported).not.toContain(ADDRESS);
            expect(reported).not.toContain(SIGNATURE);
        });
    });

    describe('reportVerify', () => {
        const reportVerify = (deps: MockDeps, result: Result<void, SignVerifyError>, hex = false) =>
            createSignVerifyReporter(deps).reportVerify({ networkSymbol: SYMBOL, hex }, result);

        it('reports a successful verify', () => {
            const deps = createDeps();
            reportVerify(deps, ok(), true);

            expect(deps.analytics.report).toHaveBeenCalledTimes(1);
            expect(deps.analytics.report).toHaveBeenCalledWith({
                type: events.coinVerifyMessageEvent.name,
                payload: { status: 'success', symbol: 'btc', hex: true },
            });
        });

        it('reports a failed verify with the error code', () => {
            const deps = createDeps();
            reportVerify(
                deps,
                err(
                    connectErrorToSignVerifyError({
                        message: 'Invalid signature',
                        code: 'Failure_DataError',
                    }),
                ),
            );

            expect(deps.analytics.report).toHaveBeenCalledTimes(1);
            expect(deps.analytics.report).toHaveBeenCalledWith({
                type: events.coinVerifyMessageEvent.name,
                payload: {
                    status: 'error',
                    error: 'Failure_DataError',
                    symbol: 'btc',
                    hex: false,
                },
            });
        });

        it('reports a verify rejected on the device as cancelled', () => {
            const deps = createDeps();
            reportVerify(
                deps,
                err(
                    connectErrorToSignVerifyError({
                        message: 'Canceled',
                        code: 'Failure_ActionCancelled',
                    }),
                ),
            );

            expect(deps.analytics.report).toHaveBeenCalledTimes(1);
            expect(deps.analytics.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    payload: expect.objectContaining({ status: 'cancelled' }),
                }),
            );
        });

        it.each(['Method_Cancel', 'Failure_ActionCancelled'])(
            'says a verify rejected with %s was cancelled, not that it failed',
            code => {
                const deps = createDeps();
                reportVerify(
                    deps,
                    err(connectErrorToSignVerifyError({ message: 'Canceled', code })),
                );

                expect(dispatchedToastTypes(deps)).toEqual(['verify-message-cancelled']);
            },
        );

        it('says a signature that does not verify failed', () => {
            const deps = createDeps();
            reportVerify(
                deps,
                err(
                    connectErrorToSignVerifyError({
                        message: 'Invalid signature',
                        code: 'Failure_DataError',
                    }),
                ),
            );

            expect(dispatchedToastTypes(deps)).toEqual(['verify-message-error']);
        });
    });
});
