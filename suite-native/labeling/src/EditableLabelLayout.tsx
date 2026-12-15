import { type ReactNode, type Ref } from 'react';
import { Keyboard } from 'react-native';
import { useSelector } from 'react-redux';

import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

import { type DeviceKey } from '@suite-common/suite-types';
import { BottomSheetModal, TextButton, useBottomSheetModal } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useTurnOnSuiteSyncGuard } from '@suite-native/suite-sync';

import { type CombinedLabelingState, selectIsLabellingAllowed } from './selectors';

type EditableLabelLayoutParams = {
    children: (params: { onClose: () => void; ref: Ref<BottomSheetModalMethods> }) => ReactNode;
    label: string | null;
    deviceKey: DeviceKey | undefined;
    testID?: string;
};

export const EditableLabelLayout = ({
    children,
    label,
    deviceKey,
    testID,
}: EditableLabelLayoutParams) => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();

    const { handleAddLabel, isInProgress } = useTurnOnSuiteSyncGuard();

    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, deviceKey),
    );

    if (!isLabellingAllowed) return null;

    return (
        <>
            <TextButton
                onPress={() => {
                    Keyboard.dismiss();
                    handleAddLabel(openModal);
                }}
                iconRight="pencil"
                testID={testID}
                size="small"
                isLoading={isInProgress}
            >
                {label ?? <Translation id="suiteSync.addLabel" />}
            </TextButton>
            <BottomSheetModal
                ref={bottomSheetRef}
                title={<Translation id="suiteSync.label" />}
                onDismiss={closeModal}
                isCloseDisplayed={false}
            >
                {children({ ref: bottomSheetRef, onClose: closeModal })}
            </BottomSheetModal>
        </>
    );
};
