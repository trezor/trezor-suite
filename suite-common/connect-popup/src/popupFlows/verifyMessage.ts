import { CommonPopupFlow } from './CommonPopupFlow';
import {
    describeCall,
    getBitcoinCoinInfo,
    getCoinPermissions,
    getNetworkLabel,
} from '../methodInfo';

export class VerifyMessage extends CommonPopupFlow<'verifyMessage'> {
    protected getMethodInfo = async () => {
        const coinInfo = await getBitcoinCoinInfo(this.payload);

        return describeCall(
            getNetworkLabel('Verify #NETWORK message', coinInfo),
            getCoinPermissions('verify_message', [coinInfo]),
        );
    };
}
