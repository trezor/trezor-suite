import { getSerializedPath, validatePath } from '@trezor/connect-common/src/utils/pathUtils';

import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall, getRequests } from '../methodInfo';

// Suite's own contacts derive a wallet's messaging key on this path, without a screen on the
// Trezor (CONTACTS_HOT_KEY_CIPHER_KEY_VALUE in @suite-common/contacts). A host that derived it
// would read the wallet's contacts messages and answer them as the wallet, so no host gets a
// value ciphered on this path, whatever the key.
const CONTACTS_MESSAGING_KEY_PATH = "m/10017'/0'";

export class CipherKeyValue extends CommonPopupFlow<'cipherKeyValue'> {
    protected getMethodInfo = () => {
        const isContactsMessagingKey = getRequests(this.payload).some(
            ({ path }) => getSerializedPath(validatePath(path)) === CONTACTS_MESSAGING_KEY_PATH,
        );

        return describeCall(
            'Cipher key value',
            isContactsMessagingKey
                ? [{ permission: 'sign' }, { permission: 'internal' }]
                : [{ permission: 'sign' }],
        );
    };
}
