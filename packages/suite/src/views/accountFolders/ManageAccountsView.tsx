import { selectDeviceStaticSessionId } from '@suite-common/device';

import { useSelector } from '#src/hooks/suite/useSelector';

import { ManageAccounts } from './manage/ManageAccounts';

export const ManageAccountsView = () => {
    const wallet = useSelector(selectDeviceStaticSessionId);

    return wallet ? <ManageAccounts key={wallet} /> : null;
};
