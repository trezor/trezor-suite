import { type ReactNode } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';
import { TitleHeader, VStack } from '@suite-native/atoms';
import { Screen } from '@suite-native/navigation';

import { PassphraseScreenHeader } from './PassphraseScreenHeader';

type PassphraseContentScreenWrapperProps = {
    deviceKey: DeviceKey | undefined;
    children: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
};

export const PassphraseContentScreenWrapper = ({
    deviceKey,
    children,
    title,
    subtitle,
}: PassphraseContentScreenWrapperProps) => (
    <Screen header={<PassphraseScreenHeader deviceKey={deviceKey} />}>
        <VStack marginTop="sp8" spacing="sp16">
            <TitleHeader title={title} subtitle={subtitle} titleVariant="headline-md" />
            {children}
        </VStack>
    </Screen>
);
