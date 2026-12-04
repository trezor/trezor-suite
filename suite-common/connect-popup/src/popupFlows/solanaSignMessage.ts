import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class SolanaSignMessage extends CommonPopupFlow<'solanaSignMessage'> {
    protected getMethodInfo = () =>
        describeCall('Sign Solana message', [getCoinPermission('sol', 'sign_message')]);
}
