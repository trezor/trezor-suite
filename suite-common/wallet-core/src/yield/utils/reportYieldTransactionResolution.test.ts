import { type AnalyticsSharedEvents, events } from '@suite-common/analytics';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type ReportYieldTransactionResolutionParams,
    reportYieldTransactionResolution,
} from './reportYieldTransactionResolution';
import { mockYieldVault } from '../../../mocks';

const NOW = 1_700_000_000_000;
const DURATION_MS = 65_000;

const { token } = mockYieldVault();
const vault = mockYieldVault({
    token: { ...token, address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2' },
    rewardRate: {
        total: 0.05,
        rateType: 'APY',
        components: [{ rate: 0.05, rateType: 'APY', token, yieldSource: 'vault' }],
    },
});

const common = { action: 'continue', networkSymbol: 'eth', durationMs: DURATION_MS };
const inVault = { ...common, vaultId: vault.id };
const vaultSuccess = { ...inVault, type: 'success', wrappedNative: true, apyBreakdown: 'WETH,5' };

describe('reportYieldTransactionResolution', () => {
    const report = jest.fn();

    const reportResolution = (
        type: ReportYieldTransactionResolutionParams['pendingTransaction']['type'],
        outcome: ReportYieldTransactionResolutionParams['outcome'],
        analytics = mockAnalytics<AnalyticsSharedEvents>(report),
    ) =>
        reportYieldTransactionResolution({
            analytics,
            networkSymbol: asNetworkSymbol('eth'),
            outcome,
            pendingTransaction: {
                type,
                txid: '0xtxid',
                amount: '100',
                submittedAt: NOW - DURATION_MS,
            },
            vault,
            withdrawOperation: 'redeem',
        });

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(Date, 'now').mockReturnValue(NOW);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each([
        ['approve', events.yieldDepositEvent, { ...inVault, type: 'approve-success' }],
        ['revoke', events.yieldDepositEvent, { ...inVault, type: 'revoke-success' }],
        ['wrap', events.yieldDepositEvent, { ...inVault, type: 'wrap-success' }],
        ['deposit', events.yieldDepositEvent, vaultSuccess],
        ['withdraw', events.yieldWithdrawEvent, { ...vaultSuccess, operation: 'withdraw' }],
        ['redeem', events.yieldWithdrawEvent, { ...vaultSuccess, operation: 'redeem' }],
        [
            'unwrap',
            events.yieldWithdrawEvent,
            { ...inVault, type: 'unwrap-success', operation: 'redeem' },
        ],
        ['claim', events.yieldClaimEvent, { ...common, type: 'success' }],
    ] as const)('reports a confirmed %s', (type, event, payload) => {
        reportResolution(type, 'success');

        expect(report.mock.calls).toStrictEqual([[{ type: event.name, payload }]]);
    });

    it.each([
        ['deposit', events.yieldDepositEvent, inVault],
        ['unwrap', events.yieldWithdrawEvent, { ...inVault, operation: 'redeem' }],
        ['claim', events.yieldClaimEvent, common],
    ] as const)('reports a failed and an abandoned %s', (type, event, payload) => {
        reportResolution(type, 'error');
        reportResolution(type, 'leftPending');

        expect(report.mock.calls).toStrictEqual([
            [
                {
                    type: event.name,
                    payload: { ...payload, type: 'error', errorMessage: 'on-chain-failure' },
                },
            ],
            [{ type: event.name, payload: { ...payload, type: 'leftPending' } }],
        ]);
    });

    it.each([
        ['claim', 'success'],
        ['approve', 'success'],
        ['approve', 'error'],
    ] as const)('reports %s with %s once when two screens resolve it', (type, outcome) => {
        const analytics = mockAnalytics<AnalyticsSharedEvents>(report);

        reportResolution(type, outcome, analytics);
        reportResolution(type, outcome, analytics);

        expect(report).toHaveBeenCalledTimes(1);
    });
});
