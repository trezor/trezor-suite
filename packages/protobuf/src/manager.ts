import {
    type AnyDesc,
    type DescEnum,
    type DescExtension,
    type DescField,
    type DescFile,
    type DescMessage,
    ScalarType,
    fromBinary,
    fromJson,
    toBinary,
    toJson,
} from '@bufbuild/protobuf';
import { enumDesc, fileDesc, messageDesc } from '@bufbuild/protobuf/codegenv2';
import { file_google_protobuf_descriptor } from '@bufbuild/protobuf/wkt';

import type { MessageResponse } from './definitions';
import type { ProtobufDict } from './definitions/dict';

type ProtobufModule = Record<string, AnyDesc> | ProtobufDict;

const isProtobufDict = (mod: ProtobufModule): mod is ProtobufDict =>
    typeof mod.fileContent === 'string';

const patchLongValue = (value: unknown) => {
    if (typeof value === 'number') {
        return value;
    }

    const numericValue = Number(value);
    if (typeof value === 'bigint') {
        return Number.isSafeInteger(numericValue) ? numericValue : value.toString();
    }

    if (typeof value === 'string') {
        if (Number.isSafeInteger(numericValue)) {
            try {
                if (BigInt(value) === BigInt(numericValue)) {
                    return numericValue;
                }
            } catch {
                return value;
            }
        }

        return value;
    }

    return value;
};

const patchFieldForEncode = (field: DescField, value: unknown) => {
    if (value === undefined) {
        return value;
    }

    if (field.scalar === ScalarType.STRING) {
        if (typeof value === 'number') {
            return value.toString(); // Features.model
        }

        return value;
    }

    if (field.scalar === ScalarType.BYTES) {
        // Protobuf bytes fields are represented as hex strings in Suite payloads.
        // Convert to raw bytes before calling fromJson().
        if (typeof value === 'string') {
            return value.length === 0 ? Buffer.alloc(0) : Buffer.from(value, 'hex');
        }

        return Buffer.from(value as Uint8Array | number[]);
    }

    return value;
};

const patchFieldForDecode = (field: DescField, value: unknown) => {
    // [compatibility]: optional undefined keys should be null. Example: Features.fw_major.
    if (value === undefined) {
        return null;
    }

    if (field.scalar === ScalarType.BYTES) {
        // Keep backward compatibility: consumers expect bytes as lower-level hex strings.
        if (typeof value === 'string') {
            return Buffer.from(value, 'base64').toString('hex');
        }

        return Buffer.from(value as Uint8Array | number[]).toString('hex');
    }

    if (field.scalar === ScalarType.UINT32 || field.scalar === ScalarType.SINT32) {
        return Number(value);
    }

    if (
        field.scalar === ScalarType.INT64 ||
        field.scalar === ScalarType.UINT64 ||
        field.scalar === ScalarType.SINT64 ||
        field.scalar === ScalarType.FIXED64 ||
        field.scalar === ScalarType.SFIXED64
    ) {
        return patchLongValue(value);
    }

    return value;
};

const transformSchemaFields = (
    operation: 'encode' | 'decode',
    schema: DescMessage,
    sourceData: Record<string, unknown> | undefined,
) => {
    const transformedData: Record<string, unknown> = {};
    const transformField = operation === 'encode' ? patchFieldForEncode : patchFieldForDecode;

    schema.fields.forEach(schemaField => {
        const fieldValue = sourceData?.[schemaField.name];

        if (schemaField.fieldKind === 'list') {
            if (!Array.isArray(fieldValue)) {
                transformedData[schemaField.name] = [];
            } else if (schemaField.listKind === 'message') {
                transformedData[schemaField.name] = fieldValue.map(item =>
                    transformSchemaFields(
                        operation,
                        schemaField.message,
                        item as Record<string, unknown> | undefined,
                    ),
                );
            } else if (schemaField.listKind === 'scalar') {
                transformedData[schemaField.name] = fieldValue.map(item =>
                    transformField(schemaField, item),
                );
            } else {
                transformedData[schemaField.name] = fieldValue; // enum
            }
        } else if (schemaField.fieldKind === 'message') {
            if (!fieldValue) {
                // [compatibility]: protobufjs decode returns {} for absent optional message fields.
                transformedData[schemaField.name] = operation === 'decode' ? {} : undefined;
            } else {
                transformedData[schemaField.name] = transformSchemaFields(
                    operation,
                    schemaField.message,
                    fieldValue as Record<string, unknown>,
                );
            }
        } else if (schemaField.fieldKind === 'scalar') {
            transformedData[schemaField.name] = transformField(schemaField, fieldValue);
        } else if (schemaField.fieldKind === 'enum') {
            // [compatibility]: normalize absent optional enum fields to `null` (protobufjs sometimes returned the 0/first value)
            transformedData[schemaField.name] = transformField(schemaField, fieldValue);
        } else {
            transformedData[schemaField.name] = fieldValue; // map
        }

        if (transformedData[schemaField.name] === undefined) {
            delete transformedData[schemaField.name];
        }
    });

    return transformedData;
};

export const ProtobufManager = () => {
    // Registered definitions; the descriptors are built on first use (see buildFile).
    // The registries are prototype-free: message names come from callers, and a plain object
    // would answer `constructor` or `toString` with an inherited property.
    const dicts: Record<string, ProtobufDict | undefined> = Object.create(null);
    const messages: Record<string, DescMessage | undefined> = Object.create(null);
    const extensions: Record<string, DescExtension | undefined> = Object.create(null);
    const enums: Record<string, DescEnum | undefined> = Object.create(null);
    const files: Record<string, DescFile | undefined> = Object.create(null);
    const wireMessageIds: Record<string, number | undefined> = Object.create(null);
    const wireMessageNames: Record<number, string | undefined> = Object.create(null);

    // fileDesc() is 0.1-1.6 ms per file (14 ms for all of them), and a session usually
    // touches a handful of coin protos, so the work is deferred to the first lookup.
    const buildFile = (fileName: string): DescFile => {
        const built = files[fileName];
        if (built) {
            return built;
        }

        const dict = dicts[fileName];
        if (!dict) {
            throw new Error(`Protobuf definition ${fileName} must be loaded`);
        }

        const dependencies = dict.dependencies.map(dep =>
            dep === 'google/protobuf/descriptor' ? file_google_protobuf_descriptor : buildFile(dep),
        );

        const file = fileDesc(dict.fileContent, dependencies);
        files[fileName] = file;

        Object.entries(dict.messages).forEach(([key, [kind, ...path]]) => {
            if (kind === 'messageDesc') {
                messages[key] = messageDesc(file, ...path);
            } else if (kind === 'enumDesc') {
                enums[key] = enumDesc(file, ...path);
            }
        });

        return file;
    };

    const loadPbModule = (definitions: Record<string, AnyDesc>) => {
        Object.keys(definitions).forEach(key => {
            // @ts-expect-error noUncheckedIndexedAccess: def is guaranteed to exist (iterating own keys)
            const def: AnyDesc = definitions[key];
            if (def.kind === 'file') {
                files[key] = def;
            } else if (def.kind) {
                if (def.kind === 'message') {
                    messages[key] = def;
                } else if (def.kind === 'extension') {
                    extensions[key] = def;
                } else if (def.kind === 'enum') {
                    enums[def.name] = def;
                }
            }
        });
    };

    const load = (modules: ProtobufModule | ProtobufModule[]) => {
        const batch = Array.isArray(modules) ? modules : [modules];
        const loadedModules = new Set<ProtobufModule>();

        const loadModule = (mod: ProtobufModule) => {
            if (loadedModules.has(mod)) {
                return;
            }
            loadedModules.add(mod);

            if (isProtobufDict(mod)) {
                // Registered only; the descriptor graph is built on first use (see buildFile).
                if (dicts[mod.fileName]) {
                    return;
                }
                dicts[mod.fileName] = mod;

                Object.entries(mod.messageType).forEach(([messageName, messageId]) => {
                    wireMessageIds[messageName] = messageId;
                    wireMessageNames[messageId] ??= messageName;
                });
            } else {
                loadPbModule(mod);
            }
        };

        batch.forEach(loadModule);
    };

    // (wire_type) is a custom option this is why it is to be found in '$unknown' options
    // as { no: option_id, data: Uint8Array }
    const getWireTypeOverride = (schema: AnyDesc) => {
        const unknownOptions = schema.proto.options?.['$unknown'] ?? [];
        if (unknownOptions.length === 0) {
            return;
        }

        const wireTypeExtension = extensions['wire_type'];
        const wireTypeOption = unknownOptions.find(o => o.no === wireTypeExtension?.number);

        return wireTypeOption ? wireTypeOption.data[0] : undefined;
    };

    // A definition may be registered by a later load() call than the one that is asked for
    // its schema, so the owning file is looked up across all registered definitions.
    const buildOwner = (name: string) => {
        for (const dict of Object.values(dicts)) {
            if (dict && !files[dict.fileName] && Object.hasOwn(dict.messages, name)) {
                buildFile(dict.fileName);

                return;
            }
        }
    };

    const getMessage = (name: string) => {
        if (!messages[name]) {
            buildOwner(name);
        }

        return messages[name];
    };

    const findEnum = (enumName: string) => {
        if (!enums[enumName]) {
            buildOwner(enumName);
        }

        return enums[enumName];
    };

    const findSchema = (nameOrId: number | string) => {
        const messageTypeEnum = findEnum('MessageType');
        const thpMessageTypeEnum = findEnum('ThpMessageType');

        if (typeof nameOrId === 'string') {
            const schemaKey = `${nameOrId}Schema`;
            const schema = getMessage(schemaKey) || getMessage(nameOrId);

            if (!schema) {
                throw new Error(`Schema ${nameOrId} not found`);
            }

            // Try to find message type enum value
            // -1 is expected for ThpMessageType and other non-standard messages
            let messageType = -1;
            if (thpMessageTypeEnum) {
                const thpEnum = thpMessageTypeEnum.values.find(
                    k => k.name === 'ThpMessageType_' + schema.name,
                );
                if (thpEnum) {
                    messageType = thpEnum.number;
                }
            }

            if (messageType === -1 && messageTypeEnum) {
                const mtEnum = messageTypeEnum.values.find(
                    k => k.name === 'MessageType_' + schema.name,
                );
                if (mtEnum) {
                    messageType = mtEnum.number;
                }
            }

            if (messageType === -1) {
                messageType = wireMessageIds[nameOrId] ?? -1;
            }

            return {
                schema,
                messageType: getWireTypeOverride(schema) || messageType,
                messageName: nameOrId,
            };
        }

        // Lookup by numeric ID
        let matchedMessageType = messageTypeEnum?.value[nameOrId];
        if (!matchedMessageType && thpMessageTypeEnum) {
            matchedMessageType = thpMessageTypeEnum.value[nameOrId];
        }

        const messageName = matchedMessageType
            ? matchedMessageType.name.replace('ThpMessageType_', '').replace('MessageType_', '')
            : wireMessageNames[nameOrId];

        if (!messageName) {
            throw new Error(
                `MessageType with ID ${nameOrId} not found. Check MessageType and ThpMessageType enums.`,
            );
        }

        const schemaKey = messageName + 'Schema';
        const schema = getMessage(schemaKey) || getMessage(messageName);

        if (!schema) {
            throw new Error(
                `Schema "${messageName}" (from ID ${nameOrId}) not found. Available: ${Object.keys(messages).length}`,
            );
        }

        return {
            schema,
            messageType: getWireTypeOverride(schema) || nameOrId,
            messageName,
        };
    };

    const encode = (messageName: string, data: Record<string, unknown>) => {
        const { schema, messageType } = findSchema(messageName);

        const normalizedPayload = transformSchemaFields('encode', schema, data);
        const messageJson = fromJson(schema, normalizedPayload as Parameters<typeof fromJson>[1]);
        const encodedBytes = toBinary(schema, messageJson);

        return {
            messageType,
            message: Buffer.from(encodedBytes),
        };
    };

    const decode = (type: string | number, data: Buffer | Uint8Array) => {
        const { schema, messageName } = findSchema(type);
        const binaryPayload = Buffer.isBuffer(data) ? data : Buffer.from(data);

        // FW issue: THP codec_v1 sends Failure_InvalidProtocol as 20 bytes instead of 2
        // https://github.com/trezor/trezor-firmware/pull/6549
        const patchedPayload =
            messageName === 'Failure' &&
            binaryPayload.subarray(0, 2).compare(Buffer.from('0811', 'hex')) === 0
                ? binaryPayload.subarray(0, 2)
                : binaryPayload;

        const decoded = fromBinary(schema, patchedPayload, { readUnknownFields: false }); // , { readUnknownFields: true }
        const json = toJson(schema, decoded, { useProtoFieldName: true });
        const message = transformSchemaFields('decode', schema, json as Record<string, unknown>);

        return {
            type: messageName,
            message,
        } as MessageResponse;
    };

    // Builds the registered definitions ahead of the first call; the same build runs
    // on demand, so this only moves the cost.
    const preload = (fileName?: string) => {
        if (fileName) {
            buildFile(fileName);
        } else {
            Object.keys(dicts).forEach(buildFile);
        }
    };

    const listFiles = () => Object.keys(dicts);

    return {
        load,
        preload,
        listFiles,
        findSchema,
        findEnum,
        encode,
        decode,
    };
};
