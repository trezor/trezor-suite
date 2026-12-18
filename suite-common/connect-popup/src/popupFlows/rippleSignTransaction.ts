import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class RippleSignTransaction extends CommonPopupFlow<'rippleSignTransaction'> {
    protected getMethodInfo = () =>
        describeCall('Sign Ripple transaction', [getCoinPermission('xrp', 'sign')]);
}
