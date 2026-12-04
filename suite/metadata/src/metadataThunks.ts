import { selectDeviceByStaticSessionId } from '@suite-common/device';
import { type StaticSessionId } from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';

import * as metadataLabelingActions from './metadataLabelingActions';
import { type InitMetadataDeps } from './metadataLabelingActions';
import * as METADATA_LABELING from './metadataLabelingConstants';
import { type MetadataRootState, selectIsMetadataEnabled } from './metadataReducer';

export * from './metadataDataThunks';

type InitNewDeviceStateMetadataThunkState = MetadataRootState;

type InitNewDeviceStateMetadataThunkDeps = InitMetadataDeps;

export const initNewDeviceStateMetadataThunk = createThunk<
    void,
    StaticSessionId,
    {
        state: InitNewDeviceStateMetadataThunkState;
        extra: InitNewDeviceStateMetadataThunkDeps;
    }
>(
    '@suite/metadata/initNewDeviceStateMetadataThunk',
    async (staticSessionId, { getState, dispatch }) => {
        if (!selectIsMetadataEnabled(getState())) {
            return;
        }

        const device = selectDeviceByStaticSessionId(getState(), staticSessionId);
        const metadataPresentOnDevice = device?.metadata[METADATA_LABELING.ENCRYPTION_VERSION];

        if (!metadataPresentOnDevice) {
            await dispatch(metadataLabelingActions.initThunk(false));
        }
    },
);
