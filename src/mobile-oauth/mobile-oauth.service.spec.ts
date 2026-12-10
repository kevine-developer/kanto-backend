import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import crypto from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { MobileOAuthService } from './mobile-oauth.service.js';
import { hashPassword } from 'better-auth/crypto';

describe('MobileOAuthService (PKCE S256, Sécurité & Isolation Admin)', () => {
  let service: MobileOAuthService;
  let prismaMock: any;
  let referralServiceMock: any;

  const verifier =
    'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk_valid_verifier_123';
  const challenge = crypto
    .createHash('sha256')
    .update(verifier, 'ascii')
    .digest('base64url');
  const validState = 'state_abcdef1234567890_csrf';

  beforeEach(() => {
    process.env.OAUTH_TX_SECRET = 'test-oauth-tx-secret-kanto';
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      account: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
      },
      session: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        deleteMany: jest.fn(),
      },
      verification: {
        create: jest.fn(),
        findFirst: jest.fn(),
        deleteMany: jest.fn(),
      },
      oAuthAuthorizationCode: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
      oAuthRefreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) =>
        cb(prismaMock),
      ),
    };

    referralServiceMock = {
      claimReferral: jest.fn(),
    };

    service = new MobileOAuthService(prismaMock, referralServiceMock);
  });

  it('1. Doit rejeter une redirect_uri externe ou non autorisée (protection Open Redirect)', () => {
    expect(
      service.isAllowedRedirectUri('https://evil.example.com/callback'),
    ).toBe(false);
    expect(service.isAllowedRedirectUri('javascript:alert(1)')).toBe(false);
    expect(
      service.isAllowedRedirectUri(
        'kantomg://auth/callback\r\nSet-Cookie: a=1',
      ),
    ).toBe(false);
    expect(
      service.isAllowedRedirectUri(
        'https://auth-kanto.gastsar.fr/oauth/mobile-callback',
      ),
    ).toBe(true);
    expect(service.isAllowedRedirectUri('kantomg://auth/callback')).toBe(true);
    expect(
      service.isAllowedRedirectUri('exp://192.168.1.100:8081/--/auth/callback'),
    ).toBe(true);
    expect(service.isAllowedRedirectUri('exp+kantomg://auth/callback')).toBe(
      true,
    );
    expect(service.isAllowedRedirectUri('kantomg-dev://auth/callback')).toBe(
      true,
    );

    expect(() =>
      service.validateAuthorizeRequest({
        client_id: 'kanto-mobile',
        redirect_uri: 'https://evil.example.com/steal',
        response_type: 'code',
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state: validState,
      }),
    ).toThrow(BadRequestException);
  });

  it('2. Doit exiger PKCE S256 et rejeter plain ou state trop court', () => {
    expect(() =>
      service.validateAuthorizeRequest({
        client_id: 'kanto-mobile',
        redirect_uri: 'kantomg://auth/callback',
        response_type: 'code',
        code_challenge: challenge,
        code_challenge_method: 'plain',
        state: validState,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      service.validateAuthorizeRequest({
        client_id: 'kanto-mobile',
        redirect_uri: 'kantomg://auth/callback',
        response_type: 'code',
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state: 'short',
      }),
    ).toThrow(BadRequestException);
  });

  it('3. Doit valider la signature HMAC et le cookie CSRF sur la transaction', () => {
    const { txPayload, txToken } = service.validateAuthorizeRequest({
      client_id: 'kanto-mobile',
      redirect_uri: 'kantomg://auth/callback',
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: validState,
    });

    const verified = service.verifyTransactionAndCsrf(
      txToken,
      txPayload.csrfId,
    );
    expect(verified.state).toBe(validState);
    expect(verified.redirectUri).toBe('kantomg://auth/callback');

    expect(() =>
      service.verifyTransactionAndCsrf(txToken, 'wrong-csrf'),
    ).toThrow(ForbiddenException);
    expect(() =>
      service.verifyTransactionAndCsrf(`${txToken}tampered`, txPayload.csrfId),
    ).toThrow(UnauthorizedException);
  });

  it('4. Doit bloquer strictement les comptes ADMIN sur le parcours mobile', async () => {
    const { txPayload, txToken } = service.validateAuthorizeRequest({
      client_id: 'kanto-mobile',
      redirect_uri: 'kantomg://auth/callback',
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: validState,
    });

    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'admin-1',
      email: 'admin@kanto.mg',
      role: 'ADMIN',
      banned: false,
      status: 'ACTIVE',
      suspendedUntil: null,
      emailVerified: true,
    });

    await expect(
      service.loginWithEmail(
        { txToken, email: 'admin@kanto.mg', password: 'Password123!' },
        txPayload.csrfId,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('5. Doit authentifier un utilisateur existant, émettre un code PKCE court et l’échanger une seule fois', async () => {
    const { txPayload, txToken } = service.validateAuthorizeRequest({
      client_id: 'kanto-mobile',
      redirect_uri: 'kantomg://auth/callback',
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: validState,
    });

    const pwdHash = await hashPassword('KantoUser123!');
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'user@kanto.mg',
      name: 'Soa',
      username: 'soa',
      image: null,
      role: 'USER',
      tier: 'FREE',
      tierExpiresAt: null,
      banned: false,
      banReason: null,
      status: 'ACTIVE',
      suspendedUntil: null,
      deletionScheduledAt: null,
      emailVerified: true,
      uiLocale: 'fr',
      preferredContentLanguages: ['mg', 'fr'],
    });
    prismaMock.account.findFirst.mockResolvedValueOnce({
      id: 'acc-1',
      password: pwdHash,
    });

    let capturedCodeHash = '';
    prismaMock.oAuthAuthorizationCode.create.mockImplementationOnce(
      ({ data }: { data: { codeHash: string } }) => {
        capturedCodeHash = data.codeHash;
        return Promise.resolve({ id: 'code-rec-1', ...data });
      },
    );

    const loginRes = await service.loginWithEmail(
      { txToken, email: 'user@kanto.mg', password: 'KantoUser123!' },
      txPayload.csrfId,
    );

    const callbackUrl = new URL(loginRes.redirectUrl);
    const issuedCode = callbackUrl.searchParams.get('code')!;
    expect(callbackUrl.searchParams.get('state')).toBe(validState);
    expect(issuedCode).toBeTruthy();

    prismaMock.oAuthAuthorizationCode.findUnique.mockResolvedValueOnce({
      id: 'code-rec-1',
      codeHash: capturedCodeHash,
      clientId: 'kanto-mobile',
      userId: 'user-1',
      redirectUri: 'kantomg://auth/callback',
      codeChallenge: challenge,
      codeChallengeMethod: 'S256',
      state: validState,
      expiresAt: new Date(Date.now() + 60000),
      usedAt: null,
    });
    prismaMock.oAuthAuthorizationCode.updateMany.mockResolvedValueOnce({
      count: 1,
    });
    prismaMock.session.create.mockResolvedValueOnce({ id: 'sess-1' });
    prismaMock.oAuthRefreshToken.create.mockResolvedValueOnce({ id: 'rt-1' });

    const tokenRes = await service.exchangeToken({
      grant_type: 'authorization_code',
      client_id: 'kanto-mobile',
      code: issuedCode,
      code_verifier: verifier,
      redirect_uri: 'kantomg://auth/callback',
    });

    expect(tokenRes.token_type).toBe('Bearer');
    expect(tokenRes.access_token).toBeTruthy();
    expect(tokenRes.access_token.includes('.')).toBe(false);
    expect(tokenRes.refresh_token).toBeTruthy();
    expect(tokenRes.user.id).toBe('user-1');

    // Réutilisation du même code doit être rejetée
    prismaMock.oAuthAuthorizationCode.findUnique.mockResolvedValueOnce({
      id: 'code-rec-1',
      codeHash: capturedCodeHash,
      clientId: 'kanto-mobile',
      userId: 'user-1',
      redirectUri: 'kantomg://auth/callback',
      codeChallenge: challenge,
      codeChallengeMethod: 'S256',
      state: validState,
      expiresAt: new Date(Date.now() + 60000),
      usedAt: new Date(),
    });

    await expect(
      service.exchangeToken({
        grant_type: 'authorization_code',
        client_id: 'kanto-mobile',
        code: issuedCode,
        code_verifier: verifier,
        redirect_uri: 'kantomg://auth/callback',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('6. Doit rejeter un mauvais code_verifier PKCE', async () => {
    prismaMock.oAuthAuthorizationCode.findUnique.mockResolvedValueOnce({
      id: 'code-rec-2',
      codeHash: 'hash',
      clientId: 'kanto-mobile',
      userId: 'user-1',
      redirectUri: 'kantomg://auth/callback',
      codeChallenge: challenge,
      codeChallengeMethod: 'S256',
      state: validState,
      expiresAt: new Date(Date.now() + 60000),
      usedAt: null,
    });

    await expect(
      service.exchangeToken({
        grant_type: 'authorization_code',
        client_id: 'kanto-mobile',
        code: 'some-code',
        code_verifier:
          'wrong_verifier_abcdefghijklmnopqrstuvwxyz_1234567890_invalid',
        redirect_uri: 'kantomg://auth/callback',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('7. Doit détecter la réutilisation d’un refresh_token tourné et révoquer toute la famille', async () => {
    prismaMock.oAuthRefreshToken.findUnique.mockResolvedValueOnce({
      id: 'rt-old',
      familyId: 'fam-123',
      userId: 'user-1',
      sessionId: 'sess-1',
      expiresAt: new Date(Date.now() + 100000),
      rotatedAt: new Date(Date.now() - 5000),
      revokedAt: null,
      user: {
        id: 'user-1',
        role: 'USER',
        banned: false,
        status: 'ACTIVE',
        suspendedUntil: null,
      },
    });
    prismaMock.oAuthRefreshToken.findMany.mockResolvedValueOnce([
      { sessionId: 'sess-1' },
    ]);

    await expect(
      service.exchangeToken({
        grant_type: 'refresh_token',
        client_id: 'kanto-mobile',
        refresh_token: 'reused-raw-refresh-token',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(prismaMock.oAuthRefreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ familyId: 'fam-123' }),
      }),
    );
    expect(prismaMock.session.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ['sess-1'] } },
    });
  });

  it('8. Ne doit jamais révoquer une session ADMIN via /oauth/revoke', async () => {
    prismaMock.session.findUnique.mockResolvedValueOnce({
      id: 'admin-sess-1',
      user: { role: 'ADMIN' },
    });

    await service.revokeToken({}, 'Bearer admin-session-token');
    expect(prismaMock.session.deleteMany).not.toHaveBeenCalled();
  });

  it('9. Doit appliquer un cooldown strict (429) sur les demandes répétées de mot de passe oublié', async () => {
    const { txPayload, txToken } = service.validateAuthorizeRequest({
      client_id: 'kanto-mobile',
      redirect_uri: 'kantomg://auth/callback',
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: validState,
    });

    prismaMock.user.findUnique.mockResolvedValue(null);

    const first = await service.requestForgotPassword(
      { txToken, email: 'spam-test@kanto.mg' },
      txPayload.csrfId,
      '10.0.0.1',
    );
    expect(first.success).toBe(true);
    expect(first.cooldownSeconds).toBe(60);

    await expect(
      service.requestForgotPassword(
        { txToken, email: 'spam-test@kanto.mg' },
        txPayload.csrfId,
        '10.0.0.1',
      ),
    ).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
    });

    // Vérifie que la classe HttpException est bien levée
    let thrownError: unknown = null;
    try {
      await service.requestForgotPassword(
        { txToken, email: 'spam-test@kanto.mg' },
        txPayload.csrfId,
        '10.0.0.2',
      );
    } catch (err) {
      thrownError = err;
    }
    expect(thrownError).toBeInstanceOf(HttpException);
  });

  it('10. Doit limiter le nombre de demandes par IP sur plusieurs adresses distinctes', async () => {
    const { txPayload, txToken } = service.validateAuthorizeRequest({
      client_id: 'kanto-mobile',
      redirect_uri: 'kantomg://auth/callback',
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: validState,
    });

    prismaMock.user.findUnique.mockResolvedValue(null);

    for (let i = 1; i <= 4; i++) {
      const res = await service.requestForgotPassword(
        { txToken, email: `target-${i}@kanto.mg` },
        txPayload.csrfId,
        '192.168.1.99',
      );
      expect(res.success).toBe(true);
    }

    await expect(
      service.requestForgotPassword(
        { txToken, email: 'target-5@kanto.mg' },
        txPayload.csrfId,
        '192.168.1.99',
      ),
    ).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
    });
  });

  it('11. Doit bloquer temporairement (429) après 5 tentatives de connexion échouées', async () => {
    const { txPayload, txToken } = service.validateAuthorizeRequest({
      client_id: 'kanto-mobile',
      redirect_uri: 'kantomg://auth/callback',
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: validState,
    });

    prismaMock.user.findUnique.mockResolvedValue(null);

    for (let i = 0; i < 5; i++) {
      await expect(
        service.loginWithEmail(
          { txToken, email: 'bruteforce@kanto.mg', password: 'WrongPassword!' },
          txPayload.csrfId,
          '10.20.30.40',
        ),
      ).rejects.toThrow(UnauthorizedException);
    }

    await expect(
      service.loginWithEmail(
        { txToken, email: 'bruteforce@kanto.mg', password: 'WrongPassword!' },
        txPayload.csrfId,
        '10.20.30.40',
      ),
    ).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
    });
  });
});
