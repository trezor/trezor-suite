export {
    type ContactAddressShare,
    type ContactAttestation,
    getContactAttestationDigest,
    verifyContactAttestation,
} from './contactAttestation';
export { MAX_CONTACT_NAME_LENGTH, type ContactNameError, validateContactName } from './contactName';
export { parseContactId } from './contactId';
export { type ContactCard, encodeContactCard, parseContactCard } from './contactCard';
