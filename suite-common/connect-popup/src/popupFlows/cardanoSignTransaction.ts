import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class CardanoSignTransaction extends CommonPopupFlow<'cardanoSignTransaction'> {
    protected getMethodInfo = () =>
        describeCall('Sign Cardano transaction', [getCoinPermission('ada', 'sign')]);
}
