import { jest } from '@jest/globals';
import { RealtimeGateway } from './realtime.gateway.js';
import {
  REALTIME_CHANNELS,
  RealtimeRooms,
  SOCKET_EVENTS,
  type UserProfileRealtimePayload,
} from './realtime.constants.js';

describe('RealtimeGateway — Synchronisation profil multi-sessions', () => {
  it('souscrit au canal USER_PROFILE et diffuse uniquement vers la room du compte ciblé', async () => {
    const handlers = new Map<string, (data: any) => void>();
    const unsubscribeMock = jest.fn();

    const redisMock: any = {
      subscribe: jest.fn((channel: string, cb: (data: any) => void) => {
        handlers.set(channel, cb);
        return Promise.resolve(unsubscribeMock);
      }),
    };

    const gateway = new RealtimeGateway(
      redisMock,
      {} as any,
      {} as any,
      {} as any,
    );

    const roomEmitMock = jest.fn();
    const toMock = jest.fn(() => ({ emit: roomEmitMock }));
    const globalEmitMock = jest.fn();

    (gateway as any).server = {
      to: toMock,
      emit: globalEmitMock,
    };

    await gateway.onModuleInit();

    const profileHandler = handlers.get(REALTIME_CHANNELS.USER_PROFILE);
    expect(profileHandler).toBeDefined();

    const payload: UserProfileRealtimePayload = {
      userId: 'user-42',
      user: {
        id: 'user-42',
        name: 'Tiana Live',
        username: 'tiana_live',
        image: 'https://cdn.kanto.mg/tiana-live.png',
      },
      source: 'users.updateMe',
      timestamp: 1700000000000,
    };

    profileHandler!(payload);

    expect(toMock).toHaveBeenCalledWith(RealtimeRooms.user('user-42'));
    expect(roomEmitMock).toHaveBeenCalledWith(
      SOCKET_EVENTS.USER_PROFILE_UPDATED,
      payload,
    );
    expect(globalEmitMock).not.toHaveBeenCalled();

    // Un payload invalide sans userId sain est ignoré sans émission
    toMock.mockClear();
    roomEmitMock.mockClear();
    profileHandler!({ userId: '', user: payload.user, timestamp: 1 });
    expect(toMock).not.toHaveBeenCalled();

    gateway.onModuleDestroy();
    expect(unsubscribeMock).toHaveBeenCalled();
  });
});
