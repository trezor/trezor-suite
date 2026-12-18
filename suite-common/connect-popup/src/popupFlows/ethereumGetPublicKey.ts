import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import {
    describeCall,
    getCoinPermissions,
    getEthereumCoinInfo,
    getMultipleLabel,
    getNetworkLabel,
    getRequests,
} from '../methodInfo';

export class EthereumGetPublicKey extends AddressConfirmationFlow<'ethereumGetPublicKey'> {
    protected getMethodInfo = async () => {
        const networks = await Promise.all(getRequests(this.payload).map(getEthereumCoinInfo));
        const info =
            networks.length === 1
                ? getNetworkLabel('Export #NETWORK public key', networks[0])
                : getMultipleLabel('Export multiple #NETWORK public keys', networks);

        return describeCall(info, getCoinPermissions('read_xpub', networks));
    };
}
