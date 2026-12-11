import { type ModalRootState, selectHasActiveModal } from '@suite/modal';
import {
    type DeviceRootState,
    selectIsDeviceAuthorized,
    selectSelectedDeviceKey,
} from '@suite-common/device';

type LoadingSkeletonRootState = DeviceRootState & ModalRootState;

export const selectShouldAnimateLoadingSkeleton = (state: LoadingSkeletonRootState): boolean =>
    !selectHasActiveModal(state) && selectIsDeviceAuthorized(state, selectSelectedDeviceKey(state));
