// OAuth 相关类型，仅在 Electron 渲染环境使用

export interface OAuthTokenRequestParams {
  client_id: string;
  code: string;
  grant_type: 'authorization_code';
  redirect_uri: string;
  code_verifier?: string;
  client_secret?: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  created_at?: number;
}

export interface OAuthRefreshTokenRequestParams {
  client_id: string;
  grant_type: 'refresh_token';
  refresh_token: string;
}

export interface OAuthStoredToken {
  base_url: string;
  client_id: string;
  access_token: string;
  token_type: string;
  expires_in: number;
  created_at: number;
  expires_at: number;
  refresh_token?: string;
  scope?: string;
}
