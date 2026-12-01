import { Pressable } from 'react-native';
import { useSelector } from 'react-redux';

import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { BottomSheetModal, Button, Card, VStack, useBottomSheetModal } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { Resource } from './TronResources/Resource';
import { ResourceInfoItem } from './TronResources/ResourceInfoItem';
import { type AccountOverviewFlow } from './types';

type AccountOverviewTronResourcesProps = {
    accountKey: AccountKey;
    flowType: AccountOverviewFlow;
};

export const AccountOverviewTronResources = ({
    accountKey,
    flowType,
}: AccountOverviewTronResourcesProps) => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    // An unused account has no resources to show.
    if (account?.networkType !== 'tron' || account.empty || flowType !== 'overview') {
        return null;
    }

    const { tronResources } = account.misc;

    if (!tronResources) return null;

    const {
        availableStakedBandwidth,
        availableFreeBandwidth,
        totalStakedBandwidth,
        totalFreeBandwidth,
        availableEnergy,
        totalEnergy,
    } = tronResources;

    const availableBandwidth = availableStakedBandwidth + availableFreeBandwidth;
    const totalBandwidth = totalStakedBandwidth + totalFreeBandwidth;

    return (
        <>
            <Pressable onPress={openModal}>
                <Card>
                    <VStack spacing="sp16">
                        <Resource
                            label={
                                <Translation id="moduleAccounts.tronResources.bandwidth.label" />
                            }
                            available={availableBandwidth}
                            total={totalBandwidth}
                        />
                        <Resource
                            label={<Translation id="moduleAccounts.tronResources.energy.label" />}
                            available={availableEnergy}
                            total={totalEnergy}
                        />
                    </VStack>
                </Card>
            </Pressable>
            <BottomSheetModal ref={bottomSheetRef}>
                <VStack spacing="sp24">
                    <VStack spacing="sp20">
                        <ResourceInfoItem
                            label={
                                <Translation id="moduleAccounts.tronResources.bandwidth.label" />
                            }
                            description={
                                <Translation id="moduleAccounts.tronResources.bandwidth.description" />
                            }
                        />
                        <ResourceInfoItem
                            label={<Translation id="moduleAccounts.tronResources.energy.label" />}
                            description={
                                <Translation id="moduleAccounts.tronResources.energy.description" />
                            }
                        />
                    </VStack>
                    <Button onPress={closeModal}>
                        <Translation id="generic.buttons.gotIt" />
                    </Button>
                </VStack>
            </BottomSheetModal>
        </>
    );
};
