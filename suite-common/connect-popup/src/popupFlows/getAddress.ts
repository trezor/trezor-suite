import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import {
    describeCall,
    getBitcoinCoinInfo,
    getCoinPermissions,
    getMultipleLabel,
    getNetworkLabel,
    getRequests,
} from '../methodInfo';

export class GetAddress extends AddressConfirmationFlow<'getAddress'> {
    protected getMethodInfo = async () => {
        const coinInfos = await Promise.all(getRequests(this.payload).map(getBitcoinCoinInfo));
        const info =
            coinInfos.length === 1
                ? getNetworkLabel('Export #NETWORK address', coinInfos[0])
                : getMultipleLabel('Export multiple #NETWORK addresses', coinInfos);

        return describeCall(info, getCoinPermissions('read_address', coinInfos));
    };
}
