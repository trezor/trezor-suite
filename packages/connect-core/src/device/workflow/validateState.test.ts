import { isUnexpectedState } from './validateState';

describe(isUnexpectedState.name, () => {
    it('refuses another wallet of the same device, i.e. a wrong passphrase', () => {
        expect(isUnexpectedState('wallet@device-id:0', 'another-wallet@device-id:0')).toBe(true);
    });

    it('accepts the same wallet after the device was wiped and recovered with the same seed', () => {
        expect(isUnexpectedState('wallet@device-id:0', 'wallet@new-device-id:0')).toBe(false);
    });
});
