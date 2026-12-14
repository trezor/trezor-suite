import type { Point } from './cards';

/**
 * A real pixel viewBox, not a stretched unit square: `preserveAspectRatio: none` would render the
 * point markers as ellipses.
 */
export const WIDTH = 600;
export const HEIGHT = 140;
const PAD = 10;

export type Dot = { cx: number; cy: number; point: Point };

export type ChartGeometry = {
    lo: number;
    hi: number;
    line: string;
    dots: Dot[];
};

/**
 * The domain is the data's own range, padded: anchoring a duration trend at zero flattens exactly
 * the movement the chart exists to show.
 */
export const chartGeometry = (points: readonly Point[]): ChartGeometry | null => {
    const values = points.flatMap(point => (point.value === null ? [] : [point.value]));

    if (values.length === 0) return null;

    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = (hi - lo) * 0.15 || Math.abs(hi) * 0.1 || 1;
    const min = lo - pad;
    const span = hi + pad - min;
    const x = (index: number) =>
        points.length === 1 ? WIDTH / 2 : PAD + (index / (points.length - 1)) * (WIDTH - 2 * PAD);
    const y = (value: number) => HEIGHT - PAD - ((value - min) / span) * (HEIGHT - 2 * PAD);
    const dots = points.flatMap((point, index) =>
        point.value === null ? [] : [{ cx: x(index), cy: y(point.value), point }],
    );

    return { lo, hi, line: dots.map(({ cx, cy }) => `${cx},${cy}`).join(' '), dots };
};

export const BASELINE_Y = HEIGHT - PAD;
