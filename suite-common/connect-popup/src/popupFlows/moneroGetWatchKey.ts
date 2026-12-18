import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class MoneroGetWatchKey extends CommonPopupFlow<'moneroGetWatchKey'> {
    protected getMethodInfo = () =>
        describeCall('Export Monero watch-only credentials', [
            getCoinPermission('xmr', 'read_xpub'),
        ]);
}
