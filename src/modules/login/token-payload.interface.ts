// Hoe het lid ingelogd is. Clubleden met een Google account mogen alleen met een 'google' token werken.
export type LoginMethode = 'google' | 'lokaal';

export interface TokenPayload {
  LidID: string;
  jti?: string;              // alleen in het refresh token: verwijst naar het record in oper_login
  methode?: LoginMethode;    // ontbreekt in tokens van voor deze wijziging, die gelden als 'lokaal'
}
