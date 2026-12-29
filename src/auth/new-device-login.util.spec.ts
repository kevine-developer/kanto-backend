import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import {
  computeDeviceFingerprint,
  maskIpForLog,
  normalizeDeviceId,
  parseDeviceInfo,
  recordAndCheckNewDevice,
} from './new-device-login.util.js';

describe('new-device-login.util', () => {
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      verification: {
        findFirst: jest.fn(),
        create: jest.fn().mockResolvedValue({ id: 'ver_1' }),
        update: jest.fn().mockResolvedValue({ id: 'ver_1' }),
      },
      session: {
        count: jest.fn().mockResolvedValue(0),
      },
      oAuthRefreshToken: {
        count: jest.fn().mockResolvedValue(0),
      },
    };
  });

  it('valide proprement les identifiants d’installation x-device-id', () => {
    expect(normalizeDeviceId('dev_abcdef123456')).toBe('dev_abcdef123456');
    expect(normalizeDeviceId('short')).toBeNull();
    expect(normalizeDeviceId('bad id with spaces!')).toBeNull();
  });

  it('identifie correctement mobile natif, navigateur desktop et masque l’IP dans les logs', () => {
    expect(parseDeviceInfo('Kanto/1.0 CFNetwork', 'ios')).toEqual({
      label: 'iPhone · Application Kanto',
      platform: 'iOS',
    });
    expect(
      parseDeviceInfo(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0 Safari/537.36',
      ),
    ).toEqual({
      label: 'Google Chrome sur Windows',
      platform: 'Windows',
    });
    expect(maskIpForLog('::ffff:192.168.1.42')).toBe('192.168.1.***');
    expect(maskIpForLog('2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toBe(
      '2001:0db8:85a3:****',
    );
  });

  it('distingue deux appareils physiques identiques grâce à x-device-id', () => {
    const a = computeDeviceFingerprint({
      deviceId: 'dev_iphone_one_1234',
      userAgent: 'okhttp/4.12',
      clientPlatform: 'android',
    });
    const b = computeDeviceFingerprint({
      deviceId: 'dev_iphone_two_5678',
      userAgent: 'okhttp/4.12',
      clientPlatform: 'android',
    });
    expect(a.fingerprint).not.toBe(b.fingerprint);
  });

  it('ne déclenche PAS d’alerte lors de la première connexion absolue du compte', async () => {
    prismaMock.verification.findFirst
      .mockResolvedValueOnce(null) // existingDevice
      .mockResolvedValueOnce(null); // anyKnownDevice
    prismaMock.session.count.mockResolvedValueOnce(0);
    prismaMock.oAuthRefreshToken.count.mockResolvedValueOnce(0);

    const res = await recordAndCheckNewDevice(prismaMock, {
      userId: 'usr_1',
      deviceId: 'dev_first_123456',
      clientPlatform: 'ios',
      userAgent: 'Kanto/1.0 CFNetwork',
      ipAddress: '10.0.0.1',
    });

    expect(res.isFirstDevice).toBe(true);
    expect(res.isNewDevice).toBe(false);
    expect(prismaMock.verification.create).toHaveBeenCalledTimes(1);
  });

  it('ne déclenche PAS d’alerte lorsque l’utilisateur se reconnecte sur un appareil déjà connu', async () => {
    prismaMock.verification.findFirst
      .mockResolvedValueOnce({
        id: 'ver_known',
        value: JSON.stringify({ firstSeenAt: '2026-12-01T00:00:00.000Z' }),
      })
      .mockResolvedValueOnce({ id: 'ver_known' });

    const res = await recordAndCheckNewDevice(prismaMock, {
      userId: 'usr_1',
      deviceId: 'dev_first_123456',
      clientPlatform: 'ios',
    });

    expect(res.isNewDevice).toBe(false);
    expect(prismaMock.verification.update).toHaveBeenCalledTimes(1);
    expect(prismaMock.verification.create).not.toHaveBeenCalled();
  });

  it('déclenche une alerte lorsque le compte se connecte depuis un autre appareil', async () => {
    prismaMock.verification.findFirst
      .mockResolvedValueOnce(null) // nouvel appareil non trouvé
      .mockResolvedValueOnce({ id: 'ver_old_device' }); // ancien appareil connu existe
    prismaMock.session.count.mockResolvedValueOnce(1);
    prismaMock.oAuthRefreshToken.count.mockResolvedValueOnce(1);

    const res = await recordAndCheckNewDevice(prismaMock, {
      userId: 'usr_1',
      deviceId: 'dev_second_987654',
      clientPlatform: 'android',
      ipAddress: '41.188.10.22',
    });

    expect(res.isFirstDevice).toBe(false);
    expect(res.isNewDevice).toBe(true);
    expect(res.deviceLabel).toBe('Appareil Android · Application Kanto');
    expect(prismaMock.verification.create).toHaveBeenCalledTimes(1);
  });
});
