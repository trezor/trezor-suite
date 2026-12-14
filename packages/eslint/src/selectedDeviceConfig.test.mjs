import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { createSelectedDeviceReadersConfig } from './selectedDeviceConfig.mjs';

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));
const ruleId = 'no-restricted-imports';
const code = "import { selectSelectedDeviceKey } from '@suite-common/device';";

const eslint = new ESLint({
    cwd: repositoryRoot,
    overrideConfigFile: true,
    overrideConfig: [createSelectedDeviceReadersConfig()],
});

const lintSelectedDeviceImport = async filename => {
    const [result] = await eslint.lintText(code, { filePath: `${repositoryRoot}${filename}` });
    assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));

    return result.messages.filter(message => message.ruleId === ruleId);
};

test('keeps the choice of the device out of components and hooks', async () => {
    for (const filename of [
        'suite-native/example/src/components/DeviceCard.tsx',
        'suite-native/example/src/hooks/useDeviceCard.ts',
    ]) {
        const errors = await lintSelectedDeviceImport(filename);

        assert.equal(errors.length, 1, filename);
        assert.match(errors[0].message, /takes `deviceKey` from its caller/);
    }
});

test('lets roots and non-React code choose the device', async () => {
    for (const filename of [
        'suite-native/example/src/screens/DeviceScreen.tsx',
        'suite-native/example/src/navigation/DeviceStackNavigator.tsx',
        'suite-native/example/src/components/DeviceCard.test.tsx',
        'suite-native/example/src/deviceThunks.ts',
    ]) {
        assert.deepEqual(await lintSelectedDeviceImport(filename), [], filename);
    }
});
