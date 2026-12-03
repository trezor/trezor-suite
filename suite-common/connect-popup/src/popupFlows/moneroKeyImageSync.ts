import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class MoneroKeyImageSync extends CommonPopupFlow<'moneroKeyImageSync'> {
    protected getMethodInfo = () =>
        describeCall('Export Monero key images for spent output tracking', [
            getCoinPermission('xmr', 'read_account_info'),
        ]);
}
