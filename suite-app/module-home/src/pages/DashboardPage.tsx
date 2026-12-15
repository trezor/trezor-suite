import { ContextMessage } from '@suite/message-system';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Context } from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { Column } from '@trezor/components';
import {
    AssetFirstHomeExperiment,
    AssetsView,
    DashboardFooter,
    DashboardPromoBanner,
    HomeAssetDashboard,
    OnboardingFeedbackBanner,
    OutOfQuotaBanner,
    PageHeader,
    PortfolioCard,
    useLayout,
    useNotificationForDisconnectedDevice,
    useSelector,
} from '@trezor/suite';

type DashboardNoticesProps = {
    deviceKey: DeviceKey | undefined;
};

/**
 * What Home says regardless of which Home the user got.
 *
 * TODO: which of the old dashboard's parts belong in the new one is not settled. The quota banner
 * and the message system's dashboard notices are here because a user in the experiment should not
 * stop hearing about either, but `OnboardingFeedbackBanner` — and anything added here later — has
 * not been decided on, so it still shows only in the dashboard as it was.
 */
const DashboardNotices = ({ deviceKey }: DashboardNoticesProps) => (
    <>
        <OutOfQuotaBanner deviceKey={deviceKey} />
        <ContextMessage context={Context.getGeneral('dashboard')} />
    </>
);

type DashboardAsItWasProps = {
    deviceKey: DeviceKey | undefined;
};

const DashboardAsItWas = ({ deviceKey }: DashboardAsItWasProps) => (
    <Column gap={48} data-testid="@dashboard/index">
        <Column gap={24}>
            <DashboardNotices deviceKey={deviceKey} />
            <PortfolioCard deviceKey={deviceKey} />
            <OnboardingFeedbackBanner />
        </Column>
        <DashboardPromoBanner deviceKey={deviceKey} />
        <AssetsView deviceKey={deviceKey} />
    </Column>
);

export const DashboardPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    useLayout('Home', <PageHeader />, <DashboardFooter />);
    useNotificationForDisconnectedDevice(selectedDeviceKey);

    return (
        <AssetFirstHomeExperiment
            original={<DashboardAsItWas deviceKey={selectedDeviceKey} />}
            assetFirst={
                <Column gap={24} data-testid="@dashboard/index">
                    <DashboardNotices deviceKey={selectedDeviceKey} />
                    <HomeAssetDashboard />
                </Column>
            }
        />
    );
};
