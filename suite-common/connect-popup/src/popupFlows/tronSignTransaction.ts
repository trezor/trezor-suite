import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class TronSignTransaction extends CommonPopupFlow<'tronSignTransaction'> {
    protected getMethodInfo = () =>
        describeCall('Sign Tron transaction', [getCoinPermission('trx', 'sign')]);
}
