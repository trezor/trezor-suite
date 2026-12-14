import { toCards } from './cards';
import type { StoredRow } from './history';

const row = (overrides: StoredRow): StoredRow => ({
    ts: '2026-12-01T00:00:00.000Z',
    scenario: 'wallet-discovery',
    variant: 'T3W1',
    commitId: 'abcdef1234567',
    run: '1',
    shard: '1',
    samples: 3,
    metrics: { 'browser:totalBlockingTimeMs': 600 },
    ...overrides,
});

describe('toCards', () => {
    it('gives each scenario and device model its own card', () => {
        const cards = toCards(
            [row({}), row({ variant: 'T3T1' }), row({ scenario: 'send', variant: undefined })],
            'browser:totalBlockingTimeMs',
        );

        expect(cards.map(card => card.name)).toEqual([
            'wallet-discovery [T3W1]',
            'wallet-discovery [T3T1]',
            'send',
        ]);
    });

    it('plots the untraced point of a run that was also measured traced', () => {
        const [card] = toCards(
            [
                row({ run: '1', profiled: true, metrics: { 'browser:totalBlockingTimeMs': 900 } }),
                row({ run: '1' }),
                row({ run: '2' }),
            ],
            'browser:totalBlockingTimeMs',
        );

        expect(card?.points.map(point => [point.run, point.value])).toEqual([
            ['1', 600],
            ['2', 600],
        ]);
        expect(card?.meta).toMatch(/^2 run\(s\)/);
    });

    it('plots the traced point when only the traced row carries the metric', () => {
        const [card] = toCards(
            [
                row({ profiled: true, metrics: { 'lh:total-blocking-time': 812 } }),
                row({ metrics: { 'browser:totalBlockingTimeMs': 600 } }),
            ],
            'lh:total-blocking-time',
        );

        expect(card?.points).toEqual([
            { value: 812, commitId: 'abcdef1234567', run: '1', profiled: true },
        ]);
    });

    it("lists the latest run's numbers, untraced first, marking a traced one", () => {
        const [card] = toCards(
            [
                row({
                    profiled: true,
                    metrics: { 'browser:longTaskCount': 9, 'lh:total-blocking-time': 812 },
                    blob: { kind: 'flow-result', key: 'runs/a/flow.json' },
                }),
                row({
                    metrics: { 'browser:longTaskCount': null, 'browser:totalBlockingTimeMs': 600 },
                    blob: { kind: 'browser-report', key: 'runs/a/history.json' },
                }),
            ],
            'browser:totalBlockingTimeMs',
        );

        expect(card?.latest).toEqual([
            {
                metric: 'browser:longTaskCount',
                value: 9,
                profiled: true,
                blob: { kind: 'flow-result', key: 'runs/a/flow.json' },
            },
            {
                metric: 'browser:totalBlockingTimeMs',
                value: 600,
                profiled: false,
                blob: { kind: 'browser-report', key: 'runs/a/history.json' },
            },
            {
                metric: 'lh:total-blocking-time',
                value: 812,
                profiled: false,
                blob: { kind: 'flow-result', key: 'runs/a/flow.json' },
            },
        ]);
    });

    it('describes the latest run in the card header', () => {
        const [card] = toCards([row({ run: '1' }), row({ run: '2', shard: '3' })], 'x');

        expect(card?.meta).toBe('2 run(s) · last 2026-12-01 00:00:00Z · 3 sample(s) · shard 3');
    });
});
