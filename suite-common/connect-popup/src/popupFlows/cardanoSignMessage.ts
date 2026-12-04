import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class CardanoSignMessage extends CommonPopupFlow<'cardanoSignMessage'> {
    protected getMethodInfo = () =>
        describeCall('Sign Cardano message', [getCoinPermission('ada', 'sign')]);
}
