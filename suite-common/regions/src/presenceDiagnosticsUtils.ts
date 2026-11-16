import { type PresenceSignals } from '@suite-common/geolocation';

import { type PresenceDiagnostics } from './regionsSelectors';

export type PresenceDiagnosticsRow = { label: string; value: string };

const formatScore = (score: number) => score.toFixed(3);

const formatRestriction = ({
    isFlagEnabled,
    countries,
    threshold,
    estimate,
    isRestricted,
}: PresenceDiagnostics) => {
    if (!isFlagEnabled) {
        return 'no (flag off)';
    }

    if (!estimate) {
        return 'no (no countries)';
    }

    const configured = countries.join('+');

    if (estimate.evidence === 'none') {
        return `no (${configured}, evidence none)`;
    }

    const comparison = isRestricted ? '≥' : '<';

    return `${isRestricted ? 'yes' : 'no'} (${configured} ${formatScore(estimate.score)} ${comparison} ${threshold}, ${estimate.evidence})`;
};

const formatIpCountry = ({ signals, countryCodeFetch }: PresenceDiagnostics) => {
    if (!countryCodeFetch) {
        return 'IP not fetched yet';
    }

    const ip = `IP ${signals.ipCountry ?? 'missing'}`;

    if (countryCodeFetch.status === 'success') {
        return ip;
    }

    return `${ip} (last fetch failed at ${new Date(countryCodeFetch.timestamp).toISOString()})`;
};

const formatRegion = ({ primaryRegion, secondaryRegions }: PresenceSignals) => {
    const region = `region ${primaryRegion ?? 'none'}`;

    return secondaryRegions.length > 0
        ? `${region}, secondary ${secondaryRegions.join(', ')}`
        : region;
};

const formatSignals = (diagnostics: PresenceDiagnostics) => {
    const { signals, timeZoneCountry } = diagnostics;
    const timeZone = signals.timeZone
        ? `time zone ${signals.timeZone} (${timeZoneCountry ?? 'no country'})`
        : 'time zone missing';

    return [formatIpCountry(diagnostics), timeZone, formatRegion(signals)].join(' | ');
};

const formatMostLikelyCountry = ({ candidates }: PresenceDiagnostics) => {
    const [mostLikely] = candidates;

    if (!mostLikely) {
        return 'no signal';
    }

    const ranking = candidates
        .map(({ country, score }) => `${country} ${formatScore(score)}`)
        .join(', ');

    return `${mostLikely.country} (${ranking})`;
};

export const getPresenceDiagnosticsRows = (
    diagnostics: PresenceDiagnostics,
): PresenceDiagnosticsRow[] => [
    { label: 'Restricted', value: formatRestriction(diagnostics) },
    { label: 'Signals', value: formatSignals(diagnostics) },
    { label: 'Most likely country', value: formatMostLikelyCountry(diagnostics) },
];
