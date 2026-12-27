import fs from 'fs';
import path from 'path';

import { writeMessagesObjectToFile } from './utils';
import { messages } from '../src/messages';
import { flatten, unflatten } from '../src/utils';

const source: Record<string, string> = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '../translations/en-US.json'), 'utf8'),
);
const current = flatten(messages);

// Bring back English copy edits from Crowdin without restoring keys removed from the app.
for (const key of Object.keys(current)) {
    current[key] = source[key] ?? current[key];
}

writeMessagesObjectToFile(unflatten(current), path.resolve(__dirname, '../src/messages.ts'));
