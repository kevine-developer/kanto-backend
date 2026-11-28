import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { GeminiContentService } from './gemini-content.service.js';

describe('GeminiContentService', () => {
  let service: GeminiContentService;

  beforeEach(async () => {
    process.env.GEMINI_API_KEY = 'test_key';
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeminiContentService],
    }).compile();

    service = module.get<GeminiContentService>(GeminiContentService);
  });

  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  it('indique isConfigured=true lorsque GEMINI_API_KEY est présente', () => {
    expect(service.isConfigured()).toBe(true);
  });

  it('résout correctement les deepLinks en fonction du thème', () => {
    expect(
      service.resolveDeepLink(
        'apprentissage de la langue malgache (vocabulaire)',
      ),
    ).toBe('/(tabs)/learn');
    expect(service.resolveDeepLink('défis linguistiques et gamification')).toBe(
      '/(tabs)/play',
    );
    expect(
      service.resolveDeepLink(
        'contes et récits traditionnels malgaches (angano)',
      ),
    ).toBe('/(tabs)/explore');
  });

  it('fournit un contenu de secours culturel authentique et bilingue pour chaque thème', () => {
    const fallback = service.getFallbackBannerContent(
      'défis linguistiques et gamification',
    );
    expect(fallback).toBeDefined();
    expect(fallback.titleFr).toBeDefined();
    expect(fallback.titleMg).toBeDefined();
    expect(fallback.ctaFr).toBeDefined();
    expect(fallback.ctaMg).toBeDefined();
    expect(fallback.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(fallback.deepLink).toBe('/(tabs)/play');
  });

  it('choisit un thème valide parmi la liste prédéfinie', () => {
    const theme = service.pickRandomTheme();
    expect(typeof theme).toBe('string');
    expect(theme.length).toBeGreaterThan(5);
  });

  it('respecte le mode MG_ONLY dans le contenu de secours en alignant les champs FR sur MG', () => {
    const fallback = service.getFallbackBannerContent(
      'défis linguistiques et gamification',
      'MG_ONLY',
    );
    expect(fallback.titleFr).toBe(fallback.titleMg);
    expect(fallback.badgeFr).toBe(fallback.badgeMg);
    expect(fallback.descriptionFr).toBe(fallback.descriptionMg);
    expect(fallback.ctaFr).toBe(fallback.ctaMg);
  });

  it('respecte le mode FR_ONLY dans le contenu de secours en alignant les champs MG sur FR', () => {
    const fallback = service.getFallbackBannerContent(
      'défis linguistiques et gamification',
      'FR_ONLY',
    );
    expect(fallback.titleMg).toBe(fallback.titleFr);
    expect(fallback.badgeMg).toBe(fallback.badgeFr);
    expect(fallback.descriptionMg).toBe(fallback.descriptionFr);
    expect(fallback.ctaMg).toBe(fallback.ctaFr);
    expect(fallback.imageUrl).toBeUndefined();
  });

  it('remonte une erreur claire si Gemini échoue en 503 ou timeout sans bloquer', async () => {
    const mockGenerateContent = jest
      .fn<any>()
      .mockRejectedValue(
        new Error(
          '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}',
        ),
      );
    (service as any).ai = {
      models: { generateContent: mockGenerateContent },
    };

    await expect(
      service.generateBannerContent('culture malgache', 'BILINGUAL'),
    ).rejects.toThrow('temporairement surchargé (erreur 503');
    // Un seul appel par modèle candidat (gemini-3.8-flash + repli gemini-2.5-flash)
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it('conserve l’erreur 503 du modèle principal si le modèle de repli retourne 404', async () => {
    const mockGenerateContent = jest
      .fn<any>()
      .mockRejectedValueOnce(
        new Error(
          '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}',
        ),
      )
      .mockRejectedValueOnce(
        new Error(
          '{"error":{"code":404,"message":"This model models/gemini-2.5-flash is no longer available.","status":"NOT_FOUND"}}',
        ),
      );
    (service as any).ai = {
      models: { generateContent: mockGenerateContent },
    };

    await expect(
      service.generateBannerContent('culture malgache', 'BILINGUAL'),
    ).rejects.toThrow('temporairement surchargé (erreur 503');
  });
});
