import crypto from 'node:crypto';

export interface ParsedDeviceInfo {
  label: string;
  platform: string;
}

export interface NewDeviceCheckParams {
  userId: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  deviceId?: string | null;
  clientPlatform?: string | null;
  currentSessionId?: string | null;
  currentFamilyId?: string | null;
}

export interface NewDeviceCheckResult {
  isNewDevice: boolean;
  isFirstDevice: boolean;
  deviceLabel: string;
  platform: string;
  fingerprint: string;
  ipAddress: string | null;
  occurredAt: Date;
}

const KNOWN_DEVICE_PREFIX = 'known-device:';
const KNOWN_DEVICE_TTL_MS = 180 * 24 * 60 * 60 * 1000; // 180 jours
const DEVICE_ID_REGEX = /^[A-Za-z0-9_-]{8,128}$/;

/**
 * Valide un identifiant d'installation aléatoire anonyme fourni par l'application mobile.
 */
export function normalizeDeviceId(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!DEVICE_ID_REGEX.test(trimmed)) return null;
  return trimmed;
}

/**
 * Extrait un libellé lisible d'appareil et de plateforme depuis User-Agent et x-client-platform.
 * Ne dépend d'aucune bibliothèque tierce.
 */
export function parseDeviceInfo(
  userAgent?: string | null,
  clientPlatform?: string | null,
): ParsedDeviceInfo {
  const ua = (userAgent || '').trim();
  const uaLower = ua.toLowerCase();
  const platLower = (clientPlatform || '').trim().toLowerCase();

  // Application mobile native Kanto
  const isExpoOrNative =
    platLower === 'ios' ||
    platLower === 'android' ||
    uaLower.includes('expo') ||
    uaLower.includes('okhttp') ||
    uaLower.includes('cfnetwork') ||
    uaLower.includes('darwin');

  if (isExpoOrNative) {
    if (platLower === 'ios' || uaLower.includes('iphone') || uaLower.includes('ipad')) {
      const device = uaLower.includes('ipad') ? 'iPad' : 'iPhone';
      return {
        label: `${device} · Application Kanto`,
        platform: 'iOS',
      };
    }
    if (platLower === 'android' || uaLower.includes('android')) {
      return {
        label: 'Appareil Android · Application Kanto',
        platform: 'Android',
      };
    }
    return {
      label: 'Application mobile Kanto',
      platform: 'Mobile',
    };
  }

  // Navigateur / Desktop / Web
  let browser = 'Navigateur web';
  if (uaLower.includes('edg/')) browser = 'Microsoft Edge';
  else if (uaLower.includes('opr/') || uaLower.includes('opera')) browser = 'Opera';
  else if (uaLower.includes('chrome/') && !uaLower.includes('edg/')) browser = 'Google Chrome';
  else if (uaLower.includes('firefox/')) browser = 'Mozilla Firefox';
  else if (uaLower.includes('safari/') && !uaLower.includes('chrome/')) browser = 'Safari';

  let os = '';
  let platform = 'Web';
  if (uaLower.includes('iphone')) {
    os = 'iPhone';
    platform = 'iOS';
  } else if (uaLower.includes('ipad')) {
    os = 'iPad';
    platform = 'iOS';
  } else if (uaLower.includes('android')) {
    os = 'Android';
    platform = 'Android';
  } else if (uaLower.includes('windows')) {
    os = 'Windows';
    platform = 'Windows';
  } else if (uaLower.includes('mac os x') || uaLower.includes('macintosh')) {
    os = 'macOS';
    platform = 'macOS';
  } else if (uaLower.includes('linux')) {
    os = 'Linux';
    platform = 'Linux';
  }

  if (os) {
    return {
      label: `${browser} sur ${os}`,
      platform,
    };
  }

  if (!ua) {
    return {
      label: 'Appareil inconnu',
      platform: 'Inconnu',
    };
  }

  return {
    label: browser,
    platform,
  };
}

/**
 * Calcule une empreinte anonymisée SHA-256 représentant l'appareil.
 * - Si un identifiant d'installation stable (x-device-id) est fourni : identifie précisément l'appareil physique.
 * - Sinon (web, admin, anciennes apps) : repose sur la signature plateforme + navigateur/OS afin d'éviter
 *   les faux positifs lors d'un simple changement d'IP mobile (Wi-Fi <-> 4G).
 */
export function computeDeviceFingerprint(params: {
  deviceId?: string | null;
  userAgent?: string | null;
  clientPlatform?: string | null;
}): { fingerprint: string; deviceInfo: ParsedDeviceInfo } {
  const deviceInfo = parseDeviceInfo(params.userAgent, params.clientPlatform);
  const validDeviceId = normalizeDeviceId(params.deviceId);
  const rawMaterial = validDeviceId
    ? `id:${validDeviceId}`
    : `ua:${deviceInfo.platform}:${deviceInfo.label}`;

  const fingerprint = crypto
    .createHash('sha256')
    .update(rawMaterial, 'utf8')
    .digest('hex')
    .slice(0, 32);

  return { fingerprint, deviceInfo };
}

/**
 * Nettoie une adresse IP avant affichage ou masquage.
 */
export function cleanIpAddress(rawIp?: string | null): string | null {
  if (!rawIp || typeof rawIp !== 'string') return null;
  const first = rawIp.split(',')[0]?.trim();
  if (!first) return null;
  // Normaliser les adresses IPv4 mappées IPv6 (ex: ::ffff:192.168.1.10)
  return first.replace(/^::ffff:/i, '').slice(0, 64);
}

/**
 * Masque la partie finale d'une IP pour la journalisation technique (sans fuite sensible dans les logs).
 */
export function maskIpForLog(rawIp?: string | null): string {
  const cleaned = cleanIpAddress(rawIp);
  if (!cleaned) return 'inconnue';
  if (cleaned.includes('.')) {
    const parts = cleaned.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.${parts[2]}.***`;
    }
  }
  if (cleaned.includes(':')) {
    const parts = cleaned.split(':');
    return `${parts.slice(0, 3).join(':')}:****`;
  }
  return '***';
}

/**
 * Formate une date/heure lisible en français sur le fuseau horaire de Madagascar (EAT / UTC+3).
 */
export function formatLoginDateTime(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Indian/Antananarivo',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
    return `${formatted} (heure de Madagascar)`;
  } catch {
    return date.toISOString();
  }
}

/**
 * Vérifie si la connexion provient d'un appareil encore inconnu pour cet utilisateur
 * et mémorise l'empreinte anonymisée dans la table `verifications` (aucune migration DB requise).
 *
 * - Première connexion absolue du compte (aucune session antérieure ni appareil connu) :
 *   mémorise l'appareil sans déclencher d'alerte.
 * - Connexion ultérieure depuis le même appareil : prolonge simplement `expiresAt`, aucune alerte.
 * - Connexion depuis un autre appareil : mémorise le nouvel appareil et retourne `isNewDevice: true`.
 */
export async function recordAndCheckNewDevice(
  prisma: any,
  params: NewDeviceCheckParams,
): Promise<NewDeviceCheckResult> {
  const occurredAt = new Date();
  const ipAddress = cleanIpAddress(params.ipAddress);
  const { fingerprint, deviceInfo } = computeDeviceFingerprint({
    deviceId: params.deviceId,
    userAgent: params.userAgent,
    clientPlatform: params.clientPlatform,
  });

  const identifier = `${KNOWN_DEVICE_PREFIX}${params.userId}:${fingerprint}`;
  const expiresAt = new Date(occurredAt.getTime() + KNOWN_DEVICE_TTL_MS);

  const [existingDevice, anyKnownDevice, priorSessionsCount, priorRefreshCount] =
    await Promise.all([
      prisma.verification.findFirst({
        where: { identifier },
        select: { id: true, value: true },
      }),
      prisma.verification.findFirst({
        where: {
          identifier: { startsWith: `${KNOWN_DEVICE_PREFIX}${params.userId}:` },
        },
        select: { id: true },
      }),
      prisma.session.count({
        where: {
          userId: params.userId,
          ...(params.currentSessionId
            ? { id: { not: params.currentSessionId } }
            : {}),
        },
      }),
      prisma.oAuthRefreshToken
        ? prisma.oAuthRefreshToken.count({
            where: {
              userId: params.userId,
              ...(params.currentFamilyId
                ? { familyId: { not: params.currentFamilyId } }
                : {}),
            },
          })
        : Promise.resolve(0),
    ]);

  if (existingDevice) {
    let firstSeenAt = occurredAt.toISOString();
    try {
      const parsed = JSON.parse(existingDevice.value) as { firstSeenAt?: string };
      if (parsed?.firstSeenAt) firstSeenAt = parsed.firstSeenAt;
    } catch {
      // ignorer si ancien format
    }

    await prisma.verification
      .update({
        where: { id: existingDevice.id },
        data: {
          value: JSON.stringify({
            label: deviceInfo.label,
            platform: deviceInfo.platform,
            firstSeenAt,
            lastSeenAt: occurredAt.toISOString(),
          }),
          expiresAt,
        },
      })
      .catch(() => {});

    return {
      isNewDevice: false,
      isFirstDevice: false,
      deviceLabel: deviceInfo.label,
      platform: deviceInfo.platform,
      fingerprint,
      ipAddress,
      occurredAt,
    };
  }

  // Enregistrer le nouvel appareil dans l'historique persistant
  await prisma.verification.create({
    data: {
      identifier,
      value: JSON.stringify({
        label: deviceInfo.label,
        platform: deviceInfo.platform,
        firstSeenAt: occurredAt.toISOString(),
        lastSeenAt: occurredAt.toISOString(),
      }),
      expiresAt,
    },
  });

  const isFirstDevice =
    !anyKnownDevice && priorSessionsCount === 0 && priorRefreshCount === 0;

  return {
    isNewDevice: !isFirstDevice,
    isFirstDevice,
    deviceLabel: deviceInfo.label,
    platform: deviceInfo.platform,
    fingerprint,
    ipAddress,
    occurredAt,
  };
}
