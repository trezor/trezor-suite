import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Box, Column, Image } from '@trezor/components';
import { DeviceModelInternal, getDeviceColorVariant } from '@trezor/device-utils';
import type { ModelFor } from '@trezor/product-components';
import {
    DeviceAnimation,
    DeviceWithScene,
    getLargeModelImagePath,
} from '@trezor/product-components';
import { breakpoints } from '@trezor/theme';

import { useSelector } from '#src/hooks/suite/useSelector';
import { ContentFlex } from '#src/support/suite/ContentFlex';

type SecurityCheckLayoutProps = {
    isFailed?: boolean;
    children: React.ReactNode;
    imageMode?: 'ROTATE' | 'STATIC';
};

type RotateModel = Extract<DeviceModelInternal, ModelFor<'ROTATE'>>;

const isModelWithRotate = (model: DeviceModelInternal | undefined): model is RotateModel =>
    !!model && model !== DeviceModelInternal.UNKNOWN;

// Get device model with available rotate video → fallback unknown device to T3W1 (unknown device cannot have an image, it's appearance is unknown).
const getDeviceModelForDisplay = (
    deviceModelInternal: DeviceModelInternal | undefined,
): RotateModel =>
    isModelWithRotate(deviceModelInternal) ? deviceModelInternal : DeviceModelInternal.T3W1;

export const SecurityCheckLayout = ({
    isFailed,
    children,
    imageMode,
}: SecurityCheckLayoutProps) => {
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectSelectedDeviceKey(state)),
    );
    const model = getDeviceModelForDisplay(device?.features?.internal_model);
    const isDeviceImageRotating = imageMode === 'ROTATE';
    const deviceUnitColor = getDeviceColorVariant(device);
    const image = getLargeModelImagePath(model, deviceUnitColor);

    const getDeviceImage = () => {
        if (isFailed) {
            return (
                <DeviceWithScene
                    deviceModel={model}
                    scene="ghost"
                    width={150}
                    unitColor={device?.features?.unit_color}
                />
            );
        }

        return <Image maxHeight={300} image={image} />;
    };

    return (
        <ContentFlex breakpoint={breakpoints.tablet} gap={48} alignItems="center" width="100%">
            {model && (
                <Box
                    backgroundColor="surfaceFillRaised"
                    borderRadius={12}
                    padding={32}
                    width="100%"
                    maxWidth={260}
                >
                    <Column height="100%" justifyContent="center" alignItems="center">
                        {isDeviceImageRotating ? (
                            <DeviceAnimation
                                type="ROTATE"
                                deviceModelInternal={model}
                                deviceUnitColor={deviceUnitColor as any}
                                height={300}
                                sizeVariant="LARGE"
                            />
                        ) : (
                            getDeviceImage()
                        )}
                    </Column>
                </Box>
            )}
            <Column justifyContent="space-between" flex="1" width="100%" overflow="hidden">
                {children}
            </Column>
        </ContentFlex>
    );
};
