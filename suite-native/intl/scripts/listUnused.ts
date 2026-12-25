/* eslint-disable no-console */
import path from 'path';

import { findUsedTranslationKeys } from './findUsedTranslationKeys';
import { writeMessagesObjectToFile } from './utils';
import { messages } from '../src/messages';
import { deleteNestedTranslationKey, flatten } from '../src/utils';

const repoRoot = path.resolve(__dirname, '../../..');
const messagesPath = path.resolve(__dirname, '../src/messages.ts');

console.log('Looking for unused translation keys... 🔎');

const messageKeys = Object.keys(flatten(messages));
const usedKeys = findUsedTranslationKeys(messageKeys, repoRoot);
const unused = messageKeys.filter(key => !usedKeys.has(key));

if (unused.length > 0) {
    console.log('\n');
    for (const unusedId of unused) {
        console.log(unusedId);
    }
    console.log(`${unused.length} unused messages found. ⚠️`);

    if (process.argv.includes('--cleanup')) {
        console.log('cleaning up unused translation keys...');

        for (const unusedId of unused) {
            deleteNestedTranslationKey(messages, unusedId);
        }
        writeMessagesObjectToFile(messages, messagesPath);
        console.log('Unused translation keys cleaned up! 🎉');
    } else {
        process.exit(1);
    }
} else {
    console.log('No unused translation keys found! 🎉');
}
