import { Chart } from './Chart';
import type { CardModel } from './cards';
import { formatValue } from './format';

export const Card = ({ card }: { card: CardModel }) => (
    <section className="card">
        <h2>{card.name}</h2>
        <p className="meta">{card.meta}</p>
        <Chart points={card.points} />
        <table>
            <tr>
                <th>metric</th>
                <th style={{ textAlign: 'right' }}>latest</th>
                <th />
            </tr>
            {card.latest.map(({ metric, value, profiled, blob }) => (
                <tr key={metric}>
                    <td>{metric}</td>
                    <td className="n">{`${formatValue(value)}${profiled ? ' (profiled)' : ''}`}</td>
                    <td>
                        {/* The key is a path under this prefix, never a whole URL, so a stored
                            value cannot choose the scheme. */}
                        {blob && <a href={`../${blob.key}`}>{blob.kind}</a>}
                    </td>
                </tr>
            ))}
        </table>
    </section>
);
