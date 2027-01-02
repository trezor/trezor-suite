import { mockGeolocationStateInCountry } from '@suite-common/geolocation/mocks';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';

const restriction = Feature.regions.presenceRestriction;

export const mockRestrictedEarnRegion = {
    geolocation: mockGeolocationStateInCountry('GB'),
    messageSystem: mockMessageSystemStateWithFeatureFlags(
        { [restriction]: true },
        { [restriction]: { countries: ['GB'] } },
    ),
};
