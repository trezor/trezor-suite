import {
    SuiteLifecycleMark,
    getSuiteLifecycleMarkTime,
    getSuiteLifecycleMarkTimes,
    markSuiteLifecycle,
} from './suiteLifecycleMarks';

describe('suite lifecycle marks', () => {
    afterEach(() => {
        performance.clearMarks();
        performance.clearMeasures();
    });

    it('reads null before a step was marked', () => {
        expect(getSuiteLifecycleMarkTimes()).toEqual({
            'suite:init': null,
            'suite:ready': null,
            'suite:interactive': null,
        });
    });

    it('marks a step and keeps the first time of a step marked twice', () => {
        markSuiteLifecycle(SuiteLifecycleMark.Init);
        const first = getSuiteLifecycleMarkTime(SuiteLifecycleMark.Init);

        expect(first).toEqual(expect.any(Number));

        markSuiteLifecycle(SuiteLifecycleMark.Init);

        expect(getSuiteLifecycleMarkTime(SuiteLifecycleMark.Init)).toBe(first);
        expect(getSuiteLifecycleMarkTimes()).toEqual({
            'suite:init': first,
            'suite:ready': null,
            'suite:interactive': null,
        });
    });

    it('measures a step from the time origin to its mark', () => {
        markSuiteLifecycle(SuiteLifecycleMark.Ready);

        const markTime = getSuiteLifecycleMarkTime(SuiteLifecycleMark.Ready) ?? Number.NaN;
        const measures = performance.getEntriesByName(SuiteLifecycleMark.Ready, 'measure');

        expect(markTime).not.toBeNaN();
        expect(measures).toHaveLength(1);
        expect(measures.at(0)?.startTime).toBe(0);
        expect(measures.at(0)?.duration).toBeGreaterThanOrEqual(markTime);
        expect(measures.at(0)?.duration).toBeLessThan(markTime + 100);
    });
});
