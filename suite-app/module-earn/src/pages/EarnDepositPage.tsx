import { selectSelectedDeviceKey } from '@suite-common/device';
import { EarnLayoutFallback, YieldDeposit, useEarnLayout, useSelector } from '@trezor/suite';

export const EarnDepositPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const result = useEarnLayout({
        type: 'deposit',
        fallbackTitleId: 'TR_EARN_YIELD_DEPOSIT',
        deviceKey: selectedDeviceKey,
    });

    if (result.status !== 'valid') {
        return <EarnLayoutFallback layoutState={result} />;
    }

    return (
        <YieldDeposit account={result.account} vault={result.vault} deviceKey={selectedDeviceKey} />
    );
};
