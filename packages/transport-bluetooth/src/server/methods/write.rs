use crate::server::{
    adapter_manager::{AdapterError, AdapterManager},
    device::CHARACTERISTIC_RX,
    types::{MethodError, MethodResult, WriteParams, WsResponsePayload},
    utils,
};
use btleplug::api::{CharPropFlags, Peripheral as _, WriteType};
use log::info;

// A write without response must fit one BLE packet; a longer one stalls the stack on macOS.
// Same size as the client's chunk (`chunkSize` in src/client/bluetooth-api.ts).
const MAX_WRITE_WITHOUT_RESPONSE_LEN: usize = 244;

fn check_write_len(len: usize, with_response: bool) -> Result<(), MethodError> {
    if !with_response && len > MAX_WRITE_WITHOUT_RESPONSE_LEN {
        return Err(MethodError::InvalidParams(format!(
            "write without response is limited to {MAX_WRITE_WITHOUT_RESPONSE_LEN} bytes"
        )));
    }
    Ok(())
}

pub async fn write(manager: AdapterManager, params: WriteParams) -> MethodResult {
    let WriteParams {
        id,
        data,
        with_response,
    } = params;

    check_write_len(data.len(), with_response)?;

    info!("write {id}");

    manager.get_powered_adapter_or_die().await?;
    let peripheral = manager.get_peripheral_or_die(&id).await?;
    let is_connected = peripheral.is_connected().await.unwrap_or(false);
    if !is_connected {
        return Err(MethodError::Adapter(AdapterError::PeripheralNotConnected));
    }

    // windows WithResponse takes too long. ~3000ms
    let (write_type, write_flag) = if with_response {
        (WriteType::WithResponse, CharPropFlags::WRITE)
    } else {
        (
            WriteType::WithoutResponse,
            CharPropFlags::WRITE_WITHOUT_RESPONSE,
        )
    };

    utils::wait_for_characteristics(&peripheral).await?;

    let characteristics = peripheral.characteristics();
    let Some(rx) = characteristics
        .iter()
        .find(|c| c.uuid == CHARACTERISTIC_RX && c.properties.contains(write_flag))
        .or_else(|| characteristics.iter().find(|c| c.uuid == CHARACTERISTIC_RX))
    else {
        return Err(MethodError::Adapter(
            AdapterError::PeripheralCharacteristicNotFound,
        ));
    };

    let mut vec = vec![0; data.len()];
    for (i, val) in data.into_iter().enumerate() {
        vec[i] = val;
    }

    info!("write bytes len: {} type: {write_type:?}", vec.len());

    peripheral.write(rx, &vec, write_type).await?;

    Ok(WsResponsePayload::Success { success: true })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_write_without_response_longer_than_one_packet_is_rejected() {
        assert!(check_write_len(MAX_WRITE_WITHOUT_RESPONSE_LEN, false).is_ok());
        assert!(matches!(
            check_write_len(MAX_WRITE_WITHOUT_RESPONSE_LEN + 1, false),
            Err(MethodError::InvalidParams(_))
        ));
        assert!(check_write_len(4096, true).is_ok());
    }
}
