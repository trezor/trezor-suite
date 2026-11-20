import { Address, type rpc, xdr } from '@stellar/stellar-sdk';

/** A persistent contract data entry, as `getLedgerEntries` returns it. */
export const contractDataEntry = (contract: string, key: xdr.ScVal, val: xdr.ScVal) =>
    ({
        key: xdr.LedgerKey.contractData(
            new xdr.LedgerKeyContractData({
                contract: Address.fromString(contract).toScAddress(),
                durability: xdr.ContractDataDurability.persistent,
                key,
            }),
        ),
        val: xdr.LedgerEntryData.contractData(
            new xdr.ContractDataEntry({
                ext: xdr.ExtensionPoint.v0(),
                contract: Address.fromString(contract).toScAddress(),
                key,
                durability: xdr.ContractDataDurability.persistent,
                val,
            }),
        ),
    }) as rpc.Api.LedgerEntryResult;

/** A contract's instance entry, with `metadata` stored under `METADATA` when given. */
export const contractInstanceEntry = (
    contract: string,
    executable: xdr.ContractExecutable,
    metadata?: xdr.ScVal,
) =>
    contractDataEntry(
        contract,
        xdr.ScVal.scvLedgerKeyContractInstance(),
        xdr.ScVal.scvContractInstance(
            new xdr.ScContractInstance({
                executable,
                storage: metadata
                    ? [new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol('METADATA'), val: metadata })]
                    : [],
            }),
        ),
    );
