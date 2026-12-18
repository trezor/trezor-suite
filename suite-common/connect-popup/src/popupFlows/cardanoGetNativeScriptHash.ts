import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class CardanoGetNativeScriptHash extends CommonPopupFlow<'cardanoGetNativeScriptHash'> {
    protected getMethodInfo = () =>
        describeCall('Get Cardano native script hash', [getCoinPermission('ada', 'read_address')]);
}
