export { selectIsRegionRestrictedByCountry } from './regionsSelectors';
export { getPlaceholderCountryFromLocale } from './placeholderPresence';
export {
    type InitPresenceDetectionThunkState,
    initPresenceDetectionThunk,
} from './presenceDetectionThunks';
export {
    buildDesktopDeviceSignals,
    buildNativeDeviceSignals,
    buildWebDeviceSignals,
} from './deviceSignals';
