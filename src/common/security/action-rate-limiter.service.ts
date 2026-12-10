import {
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
} from '@nestjs/common';
import crypto from 'node:crypto';
import { RedisService } from '../../redis/redis.service.js';

interface CooldownRateState {
  blockedUntil: number;
  burstCount: number;
  burstResetAt: number;
  dailyCount: number;
  dailyResetAt: number;
}

interface ClientCounterState {
  count: number;
  resetAt: number;
}

interface FailureRateState {
  failures: number;
  resetAt: number;
  lockedUntil: number;
  lockCount: number;
}

export interface EnforceActionLimitOptions {
  action: string;
  targetKey: string;
  clientKey?: string;
  cooldownLadderSec?: readonly number[];
  burstWindowMs?: number;
  dailyMax?: number;
  dailyWindowMs?: number;
  clientMax?: number;
  clientWindowMs?: number;
  inFlightMessage?: string;
  cooldownMessage?: (waitFormatted: string) => string;
  dailyLimitMessage?: string;
}

export interface EnforceFailureLockOptions {
  action: string;
  targetKey: string;
  threshold?: number;
  windowMs?: number;
  ladderSec?: readonly number[];
}

@Injectable()
export class ActionRateLimiterService {
  private readonly inFlightLocks = new Set<string>();
  private readonly cooldownMemory = new Map<string, CooldownRateState>();
  private readonly clientMemory = new Map<string, ClientCounterState>();
  private readonly failureMemory = new Map<string, FailureRateState>();

  constructor(@Optional() private readonly redisService?: RedisService) {}

  private sha256Hex(value: string): string {
    return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
  }

  formatWaitDuration(seconds: number): string {
    if (seconds >= 3600) {
      return `${Math.ceil(seconds / 3600)} h`;
    }
    if (seconds >= 120) {
      return `${Math.ceil(seconds / 60)} min`;
    }
    return `${Math.max(1, seconds)}s`;
  }

  private async readState<T>(
    key: string,
    memoryMap: Map<string, T>,
  ): Promise<T | null> {
    if (this.redisService?.isAvailable()) {
      const cached = await this.redisService.get<T>(key);
      if (cached) return cached;
    }
    return memoryMap.get(key) ?? null;
  }

  private async writeState<T>(
    key: string,
    state: T,
    ttlSeconds: number,
    memoryMap: Map<string, T>,
  ): Promise<void> {
    if (memoryMap.size >= 3000) {
      memoryMap.clear();
    }
    memoryMap.set(key, state);
    if (this.redisService?.isAvailable()) {
      await this.redisService.set(key, state, ttlSeconds);
    }
  }

  private async clearState<T>(
    key: string,
    memoryMap: Map<string, T>,
  ): Promise<void> {
    memoryMap.delete(key);
    if (this.redisService?.isAvailable()) {
      await this.redisService.del(key);
    }
  }

  /**
   * Protège une action sensible (envoi d'e-mail, création, soumission) par :
   * 1. Verrou atomique anti-double-clic simultané
   * 2. Limite globale par client/IP
   * 3. Cooldown progressif & quota journalier par cible hachée
   */
  async enforceCooldownAndQuota(
    opts: EnforceActionLimitOptions,
  ): Promise<{ releaseLock: () => void; nextCooldownSeconds: number }> {
    const {
      action,
      targetKey,
      clientKey,
      cooldownLadderSec = [60, 120, 900],
      burstWindowMs = 15 * 60 * 1000,
      dailyMax = 5,
      dailyWindowMs = 24 * 60 * 60 * 1000,
      clientMax = 4,
      clientWindowMs = 5 * 60 * 1000,
      inFlightMessage = 'Une demande est déjà en cours. Veuillez patienter quelques secondes.',
      cooldownMessage = (wait) =>
        `Action trop fréquente. Veuillez patienter ${wait} avant de réessayer.`,
      dailyLimitMessage = 'Limite quotidienne atteinte pour cette opération. Réessayez plus tard.',
    } = opts;

    const targetHash = this.sha256Hex(`${action}:${targetKey}`);
    const lockKey = `${action}:${targetHash}`;

    if (this.inFlightLocks.has(lockKey)) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'TOO_MANY_REQUESTS',
          retryAfterSeconds: cooldownLadderSec[0] ?? 60,
          message: inFlightMessage,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    this.inFlightLocks.add(lockKey);

    try {
      const now = Date.now();

      if (clientKey && clientMax > 0) {
        const clientHash = this.sha256Hex(`${action}:client:${clientKey}`);
        const clientStoreKey = `rl:client:${clientHash}`;
        const existingClient = await this.readState<ClientCounterState>(
          clientStoreKey,
          this.clientMemory,
        );

        if (existingClient && now < existingClient.resetAt) {
          if (existingClient.count >= clientMax) {
            const retryAfterSeconds = Math.max(
              1,
              Math.ceil((existingClient.resetAt - now) / 1000),
            );
            throw new HttpException(
              {
                statusCode: HttpStatus.TOO_MANY_REQUESTS,
                error: 'TOO_MANY_REQUESTS',
                retryAfterSeconds,
                message: cooldownMessage(
                  this.formatWaitDuration(retryAfterSeconds),
                ),
              },
              HttpStatus.TOO_MANY_REQUESTS,
            );
          }
        }

        const nextClientState: ClientCounterState =
          existingClient && now < existingClient.resetAt
            ? {
                count: existingClient.count + 1,
                resetAt: existingClient.resetAt,
              }
            : {
                count: 1,
                resetAt: now + clientWindowMs,
              };

        await this.writeState(
          clientStoreKey,
          nextClientState,
          Math.max(1, Math.ceil(clientWindowMs / 1000)),
          this.clientMemory,
        );
      }

      const targetStoreKey = `rl:target:${targetHash}`;
      const existingTarget = await this.readState<CooldownRateState>(
        targetStoreKey,
        this.cooldownMemory,
      );

      if (existingTarget && now < existingTarget.blockedUntil) {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((existingTarget.blockedUntil - now) / 1000),
        );
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            error: 'TOO_MANY_REQUESTS',
            retryAfterSeconds,
            message: cooldownMessage(
              this.formatWaitDuration(retryAfterSeconds),
            ),
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const isSameDaily = existingTarget && now < existingTarget.dailyResetAt;
      const dailyCount = isSameDaily ? existingTarget.dailyCount : 0;
      const dailyResetAt = isSameDaily
        ? existingTarget.dailyResetAt
        : now + dailyWindowMs;

      if (dailyMax > 0 && dailyCount >= dailyMax) {
        const retryAfterSeconds = Math.max(
          60,
          Math.ceil((dailyResetAt - now) / 1000),
        );
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            error: 'TOO_MANY_REQUESTS',
            retryAfterSeconds,
            message: dailyLimitMessage,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const isSameBurst = existingTarget && now < existingTarget.burstResetAt;
      const nextBurstCount = (isSameBurst ? existingTarget.burstCount : 0) + 1;
      const burstResetAt = isSameBurst
        ? existingTarget.burstResetAt
        : now + burstWindowMs;

      const ladderIdx = Math.min(
        nextBurstCount - 1,
        Math.max(0, cooldownLadderSec.length - 1),
      );
      const nextCooldownSeconds = cooldownLadderSec[ladderIdx] ?? 60;

      const nextTargetState: CooldownRateState = {
        blockedUntil:
          nextCooldownSeconds > 0 ? now + nextCooldownSeconds * 1000 : 0,
        burstCount: nextBurstCount,
        burstResetAt,
        dailyCount: dailyCount + 1,
        dailyResetAt,
      };

      await this.writeState(
        targetStoreKey,
        nextTargetState,
        Math.max(60, Math.ceil(dailyWindowMs / 1000)),
        this.cooldownMemory,
      );

      return {
        releaseLock: () => this.inFlightLocks.delete(lockKey),
        nextCooldownSeconds,
      };
    } catch (err) {
      this.inFlightLocks.delete(lockKey);
      throw err;
    }
  }

  /**
   * Protection anti brute-force pour les tentatives de connexion.
   */
  async assertNotLockedOut(opts: EnforceFailureLockOptions): Promise<void> {
    const hash = this.sha256Hex(`${opts.action}:${opts.targetKey}`);
    const key = `rl:fail:${hash}`;
    const state = await this.readState<FailureRateState>(
      key,
      this.failureMemory,
    );
    const now = Date.now();
    if (state && now < state.lockedUntil) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((state.lockedUntil - now) / 1000),
      );
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'TOO_MANY_REQUESTS',
          retryAfterSeconds,
          message: `Trop de tentatives échouées. Veuillez patienter ${this.formatWaitDuration(retryAfterSeconds)} avant de réessayer.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async recordFailure(opts: EnforceFailureLockOptions): Promise<void> {
    const threshold = opts.threshold ?? 5;
    const windowMs = opts.windowMs ?? 10 * 60 * 1000;
    const ladderSec = opts.ladderSec ?? [60, 300, 900];
    const hash = this.sha256Hex(`${opts.action}:${opts.targetKey}`);
    const key = `rl:fail:${hash}`;
    const now = Date.now();

    const prev = await this.readState<FailureRateState>(
      key,
      this.failureMemory,
    );
    const isSameWindow = prev && now < prev.resetAt;
    const failures = (isSameWindow ? prev.failures : 0) + 1;
    let lockCount = isSameWindow ? prev.lockCount : 0;
    let lockedUntil = 0;

    if (failures >= threshold) {
      const sec =
        ladderSec[Math.min(lockCount, Math.max(0, ladderSec.length - 1))] ?? 60;
      lockedUntil = now + sec * 1000;
      lockCount += 1;
    }

    await this.writeState<FailureRateState>(
      key,
      {
        failures: failures >= threshold ? 0 : failures,
        resetAt: isSameWindow ? prev.resetAt : now + windowMs,
        lockedUntil,
        lockCount,
      },
      Math.max(60, Math.ceil(windowMs / 1000) + 900),
      this.failureMemory,
    );
  }

  async resetFailures(action: string, targetKey: string): Promise<void> {
    const hash = this.sha256Hex(`${action}:${targetKey}`);
    const key = `rl:fail:${hash}`;
    await this.clearState(key, this.failureMemory);
  }
}
