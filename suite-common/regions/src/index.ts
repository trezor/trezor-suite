export { selectIsRegionRestrictedByCountry } from './regionsSelectors';
export { getPlaceholderCountryFromLocale } from './placeholderPresence';
export {
    type InitPresenceDetectionThunkDeps,
    type InitPresenceDetectionThunkState,
    initPresenceDetectionThunk,
} from './presenceDetectionThunks';
export {
    buildDesktopDeviceSignals,
    buildNativeDeviceSignals,
    buildWebDeviceSignals,
    getIntlTimeZone,
} from './deviceSignals';
