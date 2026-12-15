import React from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Screen } from '@suite-native/navigation';
import { ThpCodeEntryScreenContent } from '@suite-native/thp';

import { ThpScreenHeader } from '../../components/thp/ThpScreenHeader';
import { useInitiateThpConnection } from '../../hooks/useInitiateThpConnection';
import { useThpScreenDismissal } from '../../hooks/useThpScreenDismissal';

export const ThpCodeEntryScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { initiateThpConnection } = useInitiateThpConnection(selectedDeviceKey);

    useThpScreenDismissal(selectedDeviceKey);

    return (
        <Screen header={<ThpScreenHeader />}>
            <ThpCodeEntryScreenContent onRetry={initiateThpConnection} />
        </Screen>
    );
};
