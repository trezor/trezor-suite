import {
    type CountryCode,
    type CountryCodeFetch,
    type GeolocationRootState,
    type PresenceEstimate,
    type PresenceEvidence,
    type PresenceSignals,
    estimatePresence,
    getTimeZoneCountry,
    isKnownCountryCode,
    selectCountryCode,
    selectCountryCodeFetch,
    selectDevicePresenceSignals,
} from '@suite-common/geolocation';
import {
    Feature,
    type MessageSystemRootState,
    getRegionRestrictedCountries,
    getRegionRestrictionThreshold,
    selectFeatureConfig,
} from '@suite-common/message-system';
import { type Feature as FeatureConfig } from '@suite-common/suite-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type RegionsRootState = MessageSystemRootState & GeolocationRootState;

export const createRegionsSelector = createWeakMapSelector.withTypes<RegionsRootState>();

export type PresenceRestriction = { estimate: PresenceEstimate | null; isRestricted: boolean };

export type PresenceCandidate = { country: CountryCode; score: number; evidence: PresenceEvidence };

export type PresenceDiagnostics = {
    isFlagEnabled: boolean;
    countries: CountryCode[];
    threshold: number;
    countryCodeFetch: CountryCodeFetch | null;
    signals: PresenceSignals;
    timeZoneCountry: CountryCode | null;
    estimate: PresenceEstimate | null;
    isRestricted: boolean;
    candidates: PresenceCandidate[];
};

const NOT_EVALUATED: PresenceRestriction = { estimate: null, isRestricted: false };

const getPresenceRestriction = (
    feature: FeatureConfig | undefined,
    signals: PresenceSignals,
): PresenceRestriction => {
    if (!feature?.flag) {
        return NOT_EVALUATED;
    }

    const countries = getRegionRestrictedCountries(feature);

    if (countries.length === 0) {
        return NOT_EVALUATED;
    }

    const estimate = estimatePresence(countries, signals);

    return {
        estimate,
        isRestricted:
            estimate.evidence !== 'none' &&
            estimate.score >= getRegionRestrictionThreshold(feature),
    };
};

export const selectPresenceRestrictionFeature = (state: MessageSystemRootState) =>
    selectFeatureConfig(state, Feature.regions.presenceRestriction);

export const selectPresenceSignals = createRegionsSelector(
    [selectCountryCode, selectDevicePresenceSignals],
    (ipCountry, deviceSignals): PresenceSignals => ({
        ipCountry,
        timeZone: deviceSignals?.timeZone ?? null,
        primaryRegion: deviceSignals?.primaryRegion ?? null,
        secondaryRegions: deviceSignals?.secondaryRegions ?? [],
    }),
);

export const selectPresenceRestriction = createRegionsSelector(
    [selectPresenceRestrictionFeature, selectPresenceSignals],
    getPresenceRestriction,
);

export const selectIsRegionRestricted = (state: RegionsRootState) =>
    selectPresenceRestriction(state).isRestricted;

const getCandidates = (signals: PresenceSignals, timeZoneCountry: CountryCode | null) => {
    const countries = [
        signals.ipCountry,
        timeZoneCountry,
        signals.primaryRegion,
        ...signals.secondaryRegions,
    ].filter((country): country is CountryCode => country !== null && isKnownCountryCode(country));

    return [...new Set(countries)]
        .map(country => ({ country, ...estimatePresence([country], signals) }))
        .sort((a, b) => b.score - a.score);
};

export const selectPresenceDiagnostics = createRegionsSelector(
    [
        selectPresenceRestrictionFeature,
        selectPresenceSignals,
        selectCountryCodeFetch,
        selectPresenceRestriction,
    ],
    (feature, signals, countryCodeFetch, { estimate, isRestricted }): PresenceDiagnostics => {
        const timeZoneCountry = getTimeZoneCountry(signals.timeZone) ?? null;

        return {
            isFlagEnabled: feature?.flag === true,
            countries: getRegionRestrictedCountries(feature),
            threshold: getRegionRestrictionThreshold(feature),
            countryCodeFetch,
            signals,
            timeZoneCountry,
            estimate,
            isRestricted,
            candidates: getCandidates(signals, timeZoneCountry),
        };
    },
);
