import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class MoneroSignTransaction extends CommonPopupFlow<'moneroSignTransaction'> {
    protected getMethodInfo = () =>
        describeCall('Sign Monero transaction', [getCoinPermission('xmr', 'sign')]);
}
