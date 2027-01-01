import { BottomSheetModal, Button, TitleHeader, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { EarnEnableNetworkBottomSheet } from './EarnEnableNetworkBottomSheet';
import { EarnSelectAccountBottomSheet } from './EarnSelectAccountBottomSheet';
import { type EarnOpportunityNavigation } from '../../hooks/earn/useEarnOpportunityNavigation';
import { StakingDesktopOnlyBottomSheet } from '../staking/StakingDesktopOnlyBottomSheet';

type EarnOpportunitySheetsProps = Pick<
    EarnOpportunityNavigation,
    'stakingNavigation' | 'yieldNavigation'
>;

export const EarnOpportunitySheets = ({
    stakingNavigation,
    yieldNavigation,
}: EarnOpportunitySheetsProps) => (
    <>
        <EarnSelectAccountBottomSheet
            type="staking"
            isViewOnly={stakingNavigation.isSelectAccountViewOnly}
            ref={stakingNavigation.selectAccountSheetRef}
            accounts={stakingNavigation.chosenAccounts}
            onAccountPress={stakingNavigation.onAccountPress}
            onClose={stakingNavigation.closeSelectAccountSheet}
            onDismiss={stakingNavigation.onSelectAccountDismiss}
        />

        <EarnEnableNetworkBottomSheet
            type="staking"
            ref={stakingNavigation.enableNetworkSheetRef}
            symbol={stakingNavigation.pendingEnableSymbol}
            onEnablePress={stakingNavigation.onEnableNetworkPress}
            onDismiss={stakingNavigation.onEnableNetworkDismiss}
        />

        <StakingDesktopOnlyBottomSheet ref={stakingNavigation.infoSheetRef} />

        <BottomSheetModal ref={stakingNavigation.unsupportedNetworkSheetRef}>
            <VStack spacing="sp24" paddingHorizontal="sp8">
                <TitleHeader
                    title={<Translation id="moduleSettings.notSupported" />}
                    titleVariant="headline-sm"
                    textAlign="center"
                />
                <Button onPress={stakingNavigation.closeUnsupportedNetworkSheet}>
                    <Translation id="generic.buttons.gotIt" />
                </Button>
            </VStack>
        </BottomSheetModal>

        <EarnSelectAccountBottomSheet
            type="yield"
            ref={yieldNavigation.selectAccountSheetRef}
            accounts={yieldNavigation.chosenAccounts}
            onAccountPress={yieldNavigation.onAccountPress}
            onClose={yieldNavigation.closeSelectAccountSheet}
            onDismiss={yieldNavigation.onSelectAccountDismiss}
            tokenBalance={yieldNavigation.selectAccountTokenBalance}
        />

        <EarnEnableNetworkBottomSheet
            type="yield"
            ref={yieldNavigation.enableNetworkSheetRef}
            symbol={yieldNavigation.pendingEnableSymbol}
            onEnablePress={yieldNavigation.onEnableNetworkPress}
            onDismiss={yieldNavigation.onEnableNetworkDismiss}
        />
    </>
);
