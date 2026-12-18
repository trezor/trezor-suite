import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getBitcoinCoinInfo, getCoinPermissions, getRequests } from '../methodInfo';

export class GetOwnershipId extends CommonPopupFlow<'getOwnershipId'> {
    protected getMethodInfo = async () => {
        const requests = getRequests(this.payload);
        const coinInfos = await Promise.all(requests.map(getBitcoinCoinInfo));
        const info =
            requests.length > 1 ? 'Export multiple ownership proof ids' : 'Export ownership id';

        return describeCall(info, getCoinPermissions('read_account_info', coinInfos));
    };
}
