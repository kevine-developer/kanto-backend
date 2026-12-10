export type OAuthScreenMode = 'login' | 'register' | 'forgot-password';

export interface OAuthAuthorizeQuery {
  client_id?: string;
  redirect_uri?: string;
  response_type?: string;
  code_challenge?: string;
  code_challenge_method?: string;
  state?: string;
  nonce?: string;
  screen?: string;
  referral_code?: string;
  login_hint?: string;
  error?: string;
}

export interface OAuthTransactionPayload {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
  state: string;
  nonce?: string;
  referralCode?: string;
  csrfId: string;
  exp: number;
}

export interface SanitizedOAuthUser {
  id: string;
  email: string;
  name: string;
  username: string | null;
  image: string | null;
  role: string;
  tier: string;
  tierExpiresAt: Date | null;
  emailVerified: boolean;
  uiLocale: string | null;
  preferredContentLanguages: string[];
  status: string | null;
  deletionScheduledAt: Date | null;
}

export interface OAuthTokenResponse {
  token_type: 'Bearer';
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: SanitizedOAuthUser;
}
