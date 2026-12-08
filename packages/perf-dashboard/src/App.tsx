import { useEffect, useState } from 'preact/hooks';

import { Card } from './Card';
import { toCards } from './cards';
import { indexUrl, loadRows, metricsOf } from './history';
import type { StoredRow } from './history';
import { readParams, toPullRequest } from './params';

const PLATFORMS = ['web', 'desktop', 'android', 'ios'];

type Load = { url: string; rows: StoredRow[] };

const Empty = ({ url }: { url: string }) => (
    <p className="empty">
        No history at <code>{url}</code> yet. A branch or pull request gets an index once a run on
        it publishes.
    </p>
);

export const App = () => {
    const [initial] = useState(() => readParams(location.search));
    const [platform, setPlatform] = useState(initial.platform);
    const [branch, setBranch] = useState(initial.branch);
    const [pr, setPr] = useState(initial.pr);
    const [metric, setMetric] = useState(initial.metric);
    const [load, setLoad] = useState<Load | null>(null);

    const url = indexUrl({ platform, branch, pr });

    useEffect(() => {
        // A response that arrives after the selection changed belongs to another index.
        let current = true;

        loadRows(url).then(rows => {
            if (!current) return;
            const metrics = metricsOf(rows);

            setMetric(selected => (metrics.includes(selected) ? selected : (metrics[0] ?? '')));
            setLoad({ url, rows });
        });

        return () => {
            current = false;
        };
    }, [url]);

    const loaded = load?.url === url ? load : null;
    const metrics = loaded ? metricsOf(loaded.rows) : [];

    let content;
    if (!loaded) {
        content = <p className="empty">Loading…</p>;
    } else if (loaded.rows.length === 0) {
        content = <Empty url={url} />;
    } else {
        content = toCards(loaded.rows, metric).map(card => <Card key={card.name} card={card} />);
    }

    return (
        <>
            <h1>Suite performance history</h1>
            <p className="sub">
                Read straight from the object store — no server, no credentials. One point per run.
            </p>
            <form onSubmit={event => event.preventDefault()}>
                <label>
                    Platform
                    <select
                        value={platform}
                        onChange={event => setPlatform(event.currentTarget.value)}
                    >
                        {PLATFORMS.map(option => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Branch
                    <input
                        value={branch}
                        spellcheck={false}
                        onChange={event => {
                            setBranch(event.currentTarget.value);
                            setPr('');
                        }}
                    />
                </label>
                <label>
                    Pull request
                    <input
                        value={pr}
                        inputMode="numeric"
                        placeholder="—"
                        spellcheck={false}
                        onChange={event => {
                            const next = toPullRequest(event.currentTarget.value);

                            // Unchanged state does not re-render, so clear rejected input here.
                            event.currentTarget.value = next;
                            setPr(next);
                        }}
                    />
                </label>
                <label>
                    Metric
                    <select value={metric} onChange={event => setMetric(event.currentTarget.value)}>
                        {metrics.map(option => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </label>
            </form>
            <div>{content}</div>
        </>
    );
};
