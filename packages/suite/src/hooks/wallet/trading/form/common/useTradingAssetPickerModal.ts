import { useCallback } from 'react';

import { setConnectionModal, useDevice } from '@suite/device';
import { openModal } from '@suite/modal';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectIsAnyNetworkEnabled } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useModal } from '#src/components/suite/asset-picker/hooks/useModal';
import { useSelector } from '#src/hooks/suite/useSelector';

export const useTradingAssetPickerModal = () => {
    const { dispatch } = useServices(injectDispatch);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { device } = useDevice(selectedDeviceKey);
    const { open, openModal: openAssetPicker, closeModal, toggleModal } = useModal();
    const hasEnabledNetworks = useSelector(selectIsAnyNetworkEnabled);

    const handleOpenModal = useCallback(() => {
        if (!hasEnabledNetworks) {
            dispatch(openModal({ type: 'activate-assets' }));

            return;
        }

        if (!device?.state?.staticSessionId) {
            dispatch(setConnectionModal(true));

            return;
        }

        openAssetPicker();
    }, [dispatch, hasEnabledNetworks, device?.state?.staticSessionId, openAssetPicker]);

    return { open, openModal: handleOpenModal, closeModal, toggleModal } as const;
};
