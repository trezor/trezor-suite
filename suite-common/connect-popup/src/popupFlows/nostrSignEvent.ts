import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class NostrSignEvent extends CommonPopupFlow<'nostrSignEvent'> {
    protected getMethodInfo = () =>
        describeCall('Sign Nostr event', [getCoinPermission('nostr', 'sign')]);
}
