import { CommonPopupFlow } from './CommonPopupFlow';
import {
    describeCall,
    getCoinPermissions,
    getEthereumCoinInfo,
    getNetworkLabel,
} from '../methodInfo';

export class EthereumSignMessage extends CommonPopupFlow<'ethereumSignMessage'> {
    protected getMethodInfo = async () => {
        const network = await getEthereumCoinInfo(this.payload);

        return describeCall(
            getNetworkLabel('Sign #NETWORK message', network),
            getCoinPermissions('sign', [network]),
        );
    };
}
