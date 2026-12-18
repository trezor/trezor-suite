import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class NostrGetPublicKey extends CommonPopupFlow<'nostrGetPublicKey'> {
    protected getMethodInfo = () =>
        describeCall('Export Nostr public key', [getCoinPermission('nostr', 'read_xpub')]);
}
