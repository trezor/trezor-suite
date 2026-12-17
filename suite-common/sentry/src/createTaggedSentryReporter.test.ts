import { type Scope, captureException, captureMessage, withScope } from '@sentry/core';

import { createTaggedSentryReporter } from './createTaggedSentryReporter';

const mockScope = { setTags: jest.fn(), setLevel: jest.fn() } as unknown as Scope;

jest.mock('@sentry/core', () => ({
    withScope: jest.fn((callback: (scope: Scope) => void) => callback(mockScope)),
    captureMessage: jest.fn(),
    captureException: jest.fn(),
}));

describe(createTaggedSentryReporter.name, () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('captures a message in its own scope with the tags', () => {
        const tags = { 'error.code': 'tron_staking_txid_mismatch', 'error.kind': 'vote' };

        createTaggedSentryReporter().captureMessage('Tron txid mismatch', { tags });

        expect(withScope).toHaveBeenCalledTimes(1);
        expect(mockScope.setTags).toHaveBeenCalledWith(tags);
        expect(captureMessage).toHaveBeenCalledWith('Tron txid mismatch', mockScope);
        expect(captureException).not.toHaveBeenCalled();
    });

    it('captures an exception built from the fixed message, in its own scope with the tags', () => {
        const message = 'Failed to report the Tron staking txid.';
        const tags = { 'error.code': 'tron_staking_txid_report_failed' };

        createTaggedSentryReporter().captureException(message, { tags });

        expect(mockScope.setTags).toHaveBeenCalledWith(tags);
        expect(captureException).toHaveBeenCalledWith(new Error(message), mockScope);
        expect(captureMessage).not.toHaveBeenCalled();
        expect(mockScope.setLevel).not.toHaveBeenCalled();
    });

    it('sets the level a report names on its scope', () => {
        createTaggedSentryReporter().captureException('Tron txid mismatch', {
            tags: { 'error.code': 'tron_staking_broadcast_txid_mismatch' },
            level: 'fatal',
        });

        expect(mockScope.setLevel).toHaveBeenCalledWith('fatal');
    });
});
