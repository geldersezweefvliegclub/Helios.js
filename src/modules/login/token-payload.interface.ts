export interface TokenPayload {
  LidID: string;
  jti?: string;     // alleen in het refresh token: verwijst naar het record in oper_login
}
