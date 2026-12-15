import { selectSelectedDeviceKey } from '@suite-common/device';
import { EarnLayoutFallback, YieldWithdraw, useEarnLayout, useSelector } from '@trezor/suite';

export const EarnWithdrawPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const result = useEarnLayout({
        type: 'withdraw',
        fallbackTitleId: 'TR_EARN_YIELD_WITHDRAW_TITLE',
        deviceKey: selectedDeviceKey,
    });

    if (result.status !== 'valid') {
        return <EarnLayoutFallback layoutState={result} />;
    }

    return (
        <YieldWithdraw
            account={result.account}
            vault={result.vault}
            deviceKey={selectedDeviceKey}
        />
    );
};
