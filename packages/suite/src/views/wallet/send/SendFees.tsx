import { Fees } from '@suite/fees';
import { Card } from '@trezor/components';

import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

export const SendFees = () => {
    const { changeFeeLevel, account, feeInfo, composedLevels } = useSendFormContext();

    return (
        <Card>
            <Fees
                feeInfo={feeInfo}
                account={account}
                composedLevels={composedLevels}
                changeFeeLevel={changeFeeLevel}
            />
        </Card>
    );
};
