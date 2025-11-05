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
