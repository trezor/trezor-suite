import { useState } from 'react';

import { File } from 'expo-file-system';

import { bip329LabelSchema, injectBip329 } from '@suite-common/bip329-types';
import { Button } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useSuiteSyncErrorHandler } from '@suite-native/suite-sync';
import { useToast } from '@suite-native/toasts';
import { useServices } from '@trezor/dependency-injection';
import { type StaticSessionId } from '@trezor/device-utils';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

type Bip329ImportButtonProps = {
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
    deviceStaticSessionId: StaticSessionId;
};

export const Bip329ImportButton = ({
    accountDescriptor,
    networkSymbol,
    deviceStaticSessionId,
}: Bip329ImportButtonProps) => {
    const [isImporting, setIsImporting] = useState(false);
    const { showToast } = useToast();
    const { bip329 } = useServices(injectBip329);
    const { handleSuiteSyncError } = useSuiteSyncErrorHandler();

    const handleImport = async () => {
        setIsImporting(true);

        let content: string;
        try {
            const picked = await File.pickFileAsync();
            const file = Array.isArray(picked) ? picked[0] : picked;

            if (!file) {
                setIsImporting(false);

                return;
            }

            content = await file.text();
        } catch {
            showToast({
                intent: 'critical',
                message: (
                    <Translation id="moduleAccounts.accountSettingsBip329.import.importFailedToast" />
                ),
            });
            setIsImporting(false);

            return;
        }

        const { parseJsonl } = await import('@trezor/jsonl');
        const parsed = parseJsonl(content, bip329LabelSchema);

        if (!parsed.success) {
            showToast({
                intent: 'critical',
                message: (
                    <Translation id="moduleAccounts.accountSettingsBip329.import.invalidFileToast" />
                ),
            });
            setIsImporting(false);

            return;
        }

        const result = await bip329.import({
            deviceStaticSessionId,
            accountDescriptor,
            networkSymbol,
            bip329Labels: parsed.payload,
        });

        if (!result.success) {
            handleSuiteSyncError(result.error);
            setIsImporting(false);

            return;
        }

        showToast({
            intent: 'neutral',
            icon: 'copy',
            message: (
                <Translation id="moduleAccounts.accountSettingsBip329.import.importSuccessfulToast" />
            ),
        });
        setIsImporting(false);
    };

    return (
        <Button
            size="medium"
            onPress={handleImport}
            intent="neutral"
            priority="secondary"
            isLoading={isImporting}
            isDisabled={isImporting}
        >
            <Translation id="moduleAccounts.accountSettingsBip329.importButton" />
        </Button>
    );
};
