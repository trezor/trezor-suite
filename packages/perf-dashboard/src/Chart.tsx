import type { Point } from './cards';
import { BASELINE_Y, HEIGHT, WIDTH, chartGeometry } from './chartGeometry';
import { formatValue } from './format';

const pointTitle = ({ value, commitId, run, profiled }: Point) =>
    `${formatValue(value)} — ${commitId.slice(0, 9)} (run ${run})${profiled ? ' · profiled' : ''}`;

/** One series per card, titled by its scenario, so it needs no legend. Both ends are labelled. */
export const Chart = ({ points }: { points: Point[] }) => {
    const geometry = chartGeometry(points);

    if (!geometry) return null;

    return (
        <>
            <svg
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                role="img"
                aria-label={`trend over ${points.length} run(s)`}
            >
                <line className="grid" x1={0} y1={BASELINE_Y} x2={WIDTH} y2={BASELINE_Y} />
                <polyline className="series" points={geometry.line} />
                {geometry.dots.map(({ cx, cy, point }) => (
                    <circle
                        key={`${point.run}-${cx}`}
                        className={point.profiled ? 'dot profiled' : 'dot'}
                        cx={cx}
                        cy={cy}
                        r={4}
                    >
                        <title>{pointTitle(point)}</title>
                    </circle>
                ))}
            </svg>
            <div className="axis">
                <span>oldest</span>
                <span>{`${formatValue(geometry.lo)} – ${formatValue(geometry.hi)}`}</span>
                <span>newest</span>
            </div>
            {points.some(point => point.profiled) && (
                <p className="note">
                    Hollow points were recorded under Lighthouse tracing, which costs the app time:
                    a step where the markers change is the tracer, not the app.
                </p>
            )}
        </>
    );
};
