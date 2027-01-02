import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader } from '@suite-native/navigation';

export const YieldDepositPausedScreen = () => (
    <Screen header={<ScreenHeader closeActionType="back" />}>
        <BannerInline
            intent="info"
            title={<Translation id="earn.yieldDepositFlowScreen.paused" />}
        />
    </Screen>
);
