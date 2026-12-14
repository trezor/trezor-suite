import type { Point } from './cards';
import { HEIGHT, WIDTH, chartGeometry } from './chartGeometry';

const point = (value: number | null): Point => ({
    value,
    commitId: 'c',
    run: '1',
    profiled: false,
});

describe('chartGeometry', () => {
    it('draws nothing when no run measured the metric', () => {
        expect(chartGeometry([point(null)])).toBeNull();
    });

    it('centres a single run', () => {
        expect(chartGeometry([point(5)])?.dots[0]?.cx).toBe(WIDTH / 2);
    });

    it('spans the data range rather than starting at zero', () => {
        const geometry = chartGeometry([point(100), point(110)]);
        const [low, high] = geometry?.dots ?? [];

        expect(geometry).toMatchObject({ lo: 100, hi: 110 });
        expect(low?.cy).toBeLessThan(HEIGHT);
        expect(high?.cy).toBeGreaterThan(0);
        expect(low!.cy - high!.cy).toBeGreaterThan(HEIGHT / 2);
    });

    it('leaves a gap for a run without the metric, keeping the other runs in place', () => {
        const geometry = chartGeometry([point(1), point(null), point(3)]);

        expect(geometry?.dots.map(dot => dot.cx)).toEqual([10, WIDTH - 10]);
        expect(geometry?.line.split(' ')).toHaveLength(2);
    });
});
