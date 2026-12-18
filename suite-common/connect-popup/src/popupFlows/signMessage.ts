import { CommonPopupFlow } from './CommonPopupFlow';
import {
    describeCall,
    getBitcoinCoinInfo,
    getCoinPermissions,
    getNetworkLabel,
} from '../methodInfo';

export class SignMessage extends CommonPopupFlow<'signMessage'> {
    protected getMethodInfo = async () => {
        const coinInfo = await getBitcoinCoinInfo(this.payload);

        return describeCall(
            getNetworkLabel('Sign #NETWORK message', coinInfo),
            getCoinPermissions('sign_message', [coinInfo]),
        );
    };
}
