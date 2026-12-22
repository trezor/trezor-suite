import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { startOrRestartDiscoveryThunk } from '@suite-common/wallet-core';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { RepeatIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

export const HomeAssetFailedAccountsBanner = () => {
    const { dispatch } = useServices(injectDispatch);
    const { isLocked } = useDevice();

    return (
        <Banner
            intent="warning"
            data-testid="@dashboard/home-asset/failed-accounts"
            title={<Translation id="TR_HOME_ASSET_FAILED_ACCOUNTS_TITLE" />}
            description={<Translation id="TR_HOME_ASSET_FAILED_ACCOUNTS_DESCRIPTION" />}
            rightContent={
                <Banner.Button
                    iconLeft={RepeatIcon}
                    isLoading={isLocked()}
                    onClick={() => dispatch(startOrRestartDiscoveryThunk({ trigger: 'retry' }))}
                    data-testid="@dashboard/home-asset/failed-accounts/retry"
                >
                    <Translation id="TR_RETRY" />
                </Banner.Button>
            }
        />
    );
};
