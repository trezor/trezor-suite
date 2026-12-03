import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import {
    describeCall,
    getCoinPermissions,
    getEthereumCoinInfo,
    getMultipleLabel,
    getNetworkLabel,
    getRequests,
} from '../methodInfo';

export class EthereumGetAddress extends AddressConfirmationFlow<'ethereumGetAddress'> {
    protected getMethodInfo = async () => {
        const networks = await Promise.all(getRequests(this.payload).map(getEthereumCoinInfo));
        const info =
            networks.length === 1
                ? getNetworkLabel('Export #NETWORK address', networks[0])
                : getMultipleLabel('Export multiple #NETWORK addresses', networks);

        return describeCall(info, getCoinPermissions('read_address', networks));
    };
}
