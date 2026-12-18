import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CollectionsService } from './collections.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TargetContentType } from '../../generated/prisma/client.js';

describe('CollectionsService — Favoris universels & Carnets', () => {
  let service: CollectionsService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      favorite: {
        findFirst: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
      heritageEntry: {
        findUnique: jest.fn(),
      },
      userCollection: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CollectionsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<CollectionsService>(CollectionsService);
  });

  it('ajoute puis retire un favori universel HERITAGE_ENTRY', async () => {
    prismaMock.favorite.findFirst.mockResolvedValueOnce(null);
    prismaMock.heritageEntry.findUnique.mockResolvedValueOnce({ id: 'he-1' });
    prismaMock.favorite.create.mockResolvedValueOnce({ id: 'fav-1' });

    const added = await service.toggleFavorite('user-1', {
      targetType: TargetContentType.HERITAGE_ENTRY,
      targetId: 'he-1',
    });
    expect(added.favorited).toBe(true);
    expect(prismaMock.favorite.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'user-1',
        targetType: TargetContentType.HERITAGE_ENTRY,
        targetId: 'he-1',
        heritageEntryId: 'he-1',
      }),
    });

    prismaMock.favorite.findFirst.mockResolvedValueOnce({ id: 'fav-1' });
    const removed = await service.toggleFavorite('user-1', {
      targetType: TargetContentType.HERITAGE_ENTRY,
      targetId: 'he-1',
    });
    expect(removed.favorited).toBe(false);
  });

  it('interdit l’accès à une collection privée appartenant à un autre utilisateur', async () => {
    prismaMock.userCollection.findFirst.mockResolvedValue({
      id: 'col-1',
      userId: 'owner-2',
      isPublic: false,
      items: [],
    });

    await expect(
      service.getCollectionDetail('col-1', 'user-1'),
    ).rejects.toThrow(ForbiddenException);
  });
});
