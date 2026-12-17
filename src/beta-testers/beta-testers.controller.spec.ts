/* eslint-disable @typescript-eslint/unbound-method */
import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { BetaTestersController } from './beta-testers.controller.js';
import { BetaTestersService } from './beta-testers.service.js';
import { AuthGuard } from '../auth/index.js';
import type { Request, Response } from 'express';

describe('BetaTestersController', () => {
  let controller: BetaTestersController;
  let service: {
    register: jest.Mock<any>;
    getPublicTesterCount: jest.Mock<any>;
    verifyParticipation: jest.Mock<any>;
    resendInvitePublic: jest.Mock<any>;
    getAutomationConfig: jest.Mock<any>;
  };

  beforeEach(async () => {
    service = {
      register: jest.fn<any>(),
      getPublicTesterCount: jest.fn<any>().mockResolvedValue(42),
      verifyParticipation: jest.fn<any>(),
      resendInvitePublic: jest.fn<any>(),
      getAutomationConfig: jest.fn<any>().mockResolvedValue({
        supportEmail: 'support@kanto.mg',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BetaTestersController],
      providers: [
        {
          provide: BetaTestersService,
          useValue: service,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<BetaTestersController>(BetaTestersController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getWaitlistScript', () => {
    it('doit servir le script client avec le moteur de consentement et la soumission du formulaire', () => {
      const res = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as unknown as Response;

      controller.getWaitlistScript(res);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'application/javascript; charset=utf-8',
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('KantoConsent'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('displayFeedbackState'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('theme-toggle'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining("platforms: ['IOS']"),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('header-tester-count'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('testeurs pionniers'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('krv-barometer'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('reviews-avg-rating'),
      );
    });
  });

  describe('getBugReportScript', () => {
    it('doit servir le script client dédié au signalement de bugs', () => {
      const res = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as unknown as Response;

      controller.getBugReportScript(res);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'application/javascript; charset=utf-8',
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('selectedCategory'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('api/beta-testers/feedback'),
      );
    });
  });

  describe('getBugReportPage', () => {
    it('doit générer la page dédiée avec le deeplink app mobile et le formulaire web', async () => {
      const res = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as unknown as Response;

      await controller.getBugReportPage('BUG', 'ANDROID', 'test@kanto.mg', res);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/html; charset=utf-8',
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('kantomg://feedback?type=bug'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('Signaler une anomalie'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('bug-report-form'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('support@kanto.mg'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining(
          '<link rel="canonical" href="https://app-kanto.gastsar.fr/feedback">',
        ),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('"@type":"ContactPage"'),
      );
    });
  });

  describe('getBetaLandingPage', () => {
    it('doit générer la page d’accueil avec la bannière, les modales CGU et cookies', async () => {
      const res = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as unknown as Response;

      await controller.getBetaLandingPage(undefined, undefined, undefined, res);

      expect(service.getPublicTesterCount).not.toHaveBeenCalled();
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('header-tester-count'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('testeurs pionniers'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('krv-barometer'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('reviews-avg-rating'),
      );
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/html; charset=utf-8',
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('kanto-cookie-banner'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('kanto-cookie-modal'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('kanto-cgu-modal'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('btn-cookie-settings'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('theme-toggle'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('[data-theme="light"]'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('support@kanto.mg'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('/feedback'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('https://groups.google.com/g/communaute-kanto'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('android-group-panel'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('iOS TestFlight uniquement'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('"@type":"SoftwareApplication"'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('"@type":"FAQPage"'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('AggregateRating'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('max-image-preview:large'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('og:image:width" content="1024"'),
      );
    });

    it('doit utiliser la canonique /download sur la page /download directe sans noindex', async () => {
      const res = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as unknown as Response;
      const req = { path: '/download' } as unknown as Request;

      await controller.getBetaLandingPage(
        undefined,
        undefined,
        undefined,
        res,
        undefined,
        undefined,
        req,
      );

      expect(res.setHeader).not.toHaveBeenCalledWith(
        'X-Robots-Tag',
        'noindex, nofollow',
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining(
          '<link rel="canonical" href="https://app-kanto.gastsar.fr/download">',
        ),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('Télécharger Kanto MG'),
      );
    });

    it('doit rediriger vers /feedback si le paramètre tab=feedback est passé', async () => {
      const res = {
        setHeader: jest.fn(),
        redirect: jest.fn(),
        send: jest.fn(),
      } as unknown as Response;

      await controller.getBetaLandingPage(
        undefined,
        undefined,
        'feedback',
        res,
        'test@kanto.mg',
      );

      expect(res.redirect).toHaveBeenCalledWith(
        302,
        '/feedback?email=test%40kanto.mg',
      );
    });

    it('doit activer initialTab="download" et la bannière deeplink sur /download?from=deeplink', async () => {
      const res = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as unknown as Response;
      const req = { path: '/download' } as unknown as Request;

      await controller.getBetaLandingPage(
        'deeplink',
        'proverbe/prov_123',
        undefined,
        res,
        undefined,
        undefined,
        req,
      );

      expect(res.setHeader).toHaveBeenCalledWith(
        'X-Robots-Tag',
        'noindex, nofollow',
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('data-initial-tab="download"'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining(
          '<meta name="robots" content="noindex, nofollow">',
        ),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('deeplink-download-notice'),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.stringContaining('kantomg://proverbe/prov_123'),
      );

      const html = (res.send as jest.Mock).mock.calls[0][0] as string;
      const mainContent = html.split('<footer')[0] ?? html;
      expect(mainContent).not.toContain('btn-join-google-group');
      expect(mainContent).not.toContain('btn-android-play-confirm');
      expect(mainContent).not.toContain('btn-android-play-download');
      expect(
        mainContent.match(
          /https:\/\/groups\.google\.com\/g\/communaute-kanto/g,
        ),
      ).toHaveLength(1);
      expect(
        mainContent.match(
          /https:\/\/play\.google\.com\/apps\/testing\/com\.devengalere\.kantomg/g,
        ),
      ).toHaveLength(1);
      expect(
        mainContent.match(
          /https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.devengalere\.kantomg/g,
        ),
      ).toHaveLength(1);
      expect(mainContent.indexOf('id="telechargement"')).toBeLessThan(
        mainContent.indexOf('id="inscription"'),
      );
    });

    it('doit rejeter une cible deeplink malveillante dans targetPath', async () => {
      const res = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as unknown as Response;
      const req = { path: '/download' } as unknown as Request;

      await controller.getBetaLandingPage(
        'deeplink',
        'javascript:alert(1)',
        undefined,
        res,
        undefined,
        undefined,
        req,
      );

      expect(res.send).toHaveBeenCalledWith(
        expect.not.stringContaining('javascript:alert'),
      );
    });
  });

  describe('register', () => {
    it('doit renvoyer une réponse JSON de succès pour un nouveau candidat', async () => {
      const mockResult = {
        success: true,
        alreadyRegistered: false,
        testerId: 'tester-123',
        message: 'Votre candidature a été enregistrée avec succès !',
      };
      service.register.mockResolvedValue(mockResult);

      const req = {
        headers: { 'user-agent': 'JestClient' },
        ip: '127.0.0.1',
        is: jest.fn().mockReturnValue(true),
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      await controller.register(
        {
          email: 'nouveau@example.com',
          fullName: 'Nouveau Testeur',
          platforms: ['ANDROID'],
          termsAccepted: true,
        },
        req,
        res,
      );

      expect(service.register).toHaveBeenCalledWith(
        {
          email: 'nouveau@example.com',
          fullName: 'Nouveau Testeur',
          platforms: ['ANDROID'],
          termsAccepted: true,
        },
        '127.0.0.1',
        'JestClient',
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(mockResult);
    });

    it('doit renvoyer une réponse propre sans erreur 500 pour une adresse déjà enregistrée', async () => {
      const duplicateResult = {
        success: true,
        alreadyRegistered: false,
        message:
          'Votre inscription a bien été enregistrée ! Un e-mail récapitulatif contenant vos instructions d’accès vient de vous être envoyé.',
      };
      service.register.mockResolvedValue(duplicateResult);

      const req = {
        headers: { 'user-agent': 'JestClient' },
        ip: '127.0.0.1',
        is: jest.fn().mockReturnValue(true),
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      await controller.register(
        {
          email: 'existant@example.com',
          platforms: ['ANDROID'],
          termsAccepted: true,
        },
        req,
        res,
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(duplicateResult);
    });
  });
});
