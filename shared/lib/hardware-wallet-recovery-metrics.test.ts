/* eslint-disable @typescript-eslint/naming-convention, camelcase -- Segment-shaped assertions and destructuring match analytics schema */
import {
  Category,
  ErrorCode,
  HardwareWalletError,
  Severity,
} from '@metamask/hw-wallet-sdk';
import {
  MetaMetricsHardwareWalletDeviceType,
  MetaMetricsHardwareWalletRecoveryErrorType,
  MetaMetricsHardwareWalletRecoveryLocation,
} from '../constants/metametrics';
import {
  buildHardwareWalletRecoverySegmentProperties,
  extractHardwareWalletRecoveryErrorCodeAndMessage,
  getHardwareWalletMetricDeviceModel,
  HARDWARE_WALLET_RECOVERY_SEGMENT_PAYLOAD_KEYS,
  mapHardwareWalletRecoveryErrorType,
  mapHardwareWalletTypeToMetricDeviceType,
} from './hardware-wallet-recovery-metrics';

describe('hardware-wallet-recovery-metrics', () => {
  describe('mapHardwareWalletTypeToMetricDeviceType', () => {
    it('maps known wallet types to Segment device_type values', () => {
      expect(mapHardwareWalletTypeToMetricDeviceType('ledger')).toBe(
        MetaMetricsHardwareWalletDeviceType.Ledger,
      );
      expect(mapHardwareWalletTypeToMetricDeviceType('trezor')).toBe(
        MetaMetricsHardwareWalletDeviceType.Trezor,
      );
      expect(mapHardwareWalletTypeToMetricDeviceType('qr')).toBe(
        MetaMetricsHardwareWalletDeviceType.QrHardware,
      );
      expect(mapHardwareWalletTypeToMetricDeviceType('lattice')).toBe(
        MetaMetricsHardwareWalletDeviceType.Lattice,
      );
    });

    it('defaults unknown or schema-unlisted wallet types to Ledger', () => {
      expect(mapHardwareWalletTypeToMetricDeviceType(undefined)).toBe(
        MetaMetricsHardwareWalletDeviceType.Ledger,
      );
      expect(mapHardwareWalletTypeToMetricDeviceType('oneKey')).toBe(
        MetaMetricsHardwareWalletDeviceType.Ledger,
      );
      expect(mapHardwareWalletTypeToMetricDeviceType('unknown')).toBe(
        MetaMetricsHardwareWalletDeviceType.Ledger,
      );
    });
  });

  describe('mapHardwareWalletRecoveryErrorType', () => {
    it('maps locked device errors from numeric code', () => {
      expect(
        mapHardwareWalletRecoveryErrorType({
          code: ErrorCode.AuthenticationDeviceLocked,
        }),
      ).toBe(MetaMetricsHardwareWalletRecoveryErrorType.DeviceLocked);
    });

    it('maps blind signing errors from numeric code', () => {
      expect(
        mapHardwareWalletRecoveryErrorType({
          code: ErrorCode.DeviceStateBlindSignNotSupported,
        }),
      ).toBe(MetaMetricsHardwareWalletRecoveryErrorType.BlindSigningNotEnabled);
    });

    it('maps connection transport missing to DeviceDisconnected', () => {
      expect(
        mapHardwareWalletRecoveryErrorType({
          code: ErrorCode.ConnectionTransportMissing,
        }),
      ).toBe(MetaMetricsHardwareWalletRecoveryErrorType.DeviceDisconnected);
    });
  });

  describe('getHardwareWalletMetricDeviceModel', () => {
    it('reads device model from metadata when present', () => {
      const err = new HardwareWalletError('x', {
        code: ErrorCode.Unknown,
        severity: Severity.Info,
        category: Category.Unknown,
        userMessage: 'x',
        metadata: { deviceModel: 'Nano X' },
      });
      expect(getHardwareWalletMetricDeviceModel(err)).toBe('Nano X');
    });
  });

  describe('extractHardwareWalletRecoveryErrorCodeAndMessage', () => {
    it('serializes HardwareWalletError code and user message', () => {
      const err = new HardwareWalletError('msg', {
        code: ErrorCode.DeviceDisconnected,
        severity: Severity.Err,
        category: Category.Connection,
        userMessage: 'user facing',
      });
      const { error_code, error_message } =
        extractHardwareWalletRecoveryErrorCodeAndMessage(err);
      expect(error_code).toBe(ErrorCode[ErrorCode.DeviceDisconnected]);
      expect(error_message).toContain('user facing');
    });
  });

  describe('buildHardwareWalletRecoverySegmentProperties', () => {
    it('returns Segment-shaped property keys', () => {
      const err = new HardwareWalletError('msg', {
        code: ErrorCode.AuthenticationDeviceLocked,
        severity: Severity.Err,
        category: Category.Authentication,
        userMessage: 'unlock',
      });
      const props = buildHardwareWalletRecoverySegmentProperties({
        location: MetaMetricsHardwareWalletRecoveryLocation.Send,
        deviceType: MetaMetricsHardwareWalletDeviceType.Ledger,
        deviceModel: 'Nano S',
        errorType: MetaMetricsHardwareWalletRecoveryErrorType.DeviceLocked,
        errorTypeViewCount: 2,
        error: err,
      });
      expect(props).toMatchObject({
        location: MetaMetricsHardwareWalletRecoveryLocation.Send,
        device_type: MetaMetricsHardwareWalletDeviceType.Ledger,
        device_model: 'Nano S',
        error_type: MetaMetricsHardwareWalletRecoveryErrorType.DeviceLocked,
        error_type_view_count: 2,
      });
      expect(props.error_code).toBeTruthy();
      expect(props.error_message).toBeTruthy();
    });

    it('exposes only snake_case keys that match segment-schema hardware wallet + recovery globals', () => {
      const err = new HardwareWalletError('x', {
        code: ErrorCode.Unknown,
        severity: Severity.Info,
        category: Category.Unknown,
        userMessage: 'x',
      });
      const props = buildHardwareWalletRecoverySegmentProperties({
        location: MetaMetricsHardwareWalletRecoveryLocation.Swaps,
        deviceType: MetaMetricsHardwareWalletDeviceType.Trezor,
        deviceModel: 'N/A',
        errorType: MetaMetricsHardwareWalletRecoveryErrorType.GenericError,
        errorTypeViewCount: 1,
        error: err,
      });
      expect(Object.keys(props).sort()).toStrictEqual(
        [...HARDWARE_WALLET_RECOVERY_SEGMENT_PAYLOAD_KEYS].sort(),
      );
    });
  });
});
