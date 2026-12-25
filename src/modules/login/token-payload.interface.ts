// Hoe het lid ingelogd is. Clubleden met een Google account mogen alleen met een 'google' token werken, systeem accounts
// alleen met een 'sleutel' token (Login/Systeem).
export type LoginMethode = 'google' | 'lokaal' | 'sleutel';

export interface TokenPayload {
  LidID: string;
  jti?: string;              // alleen in het refresh token: verwijst naar het record in oper_login
  methode?: LoginMethode;    // ontbreekt in tokens van voor deze wijziging, die gelden als 'lokaal'
  kid?: string;              // alleen bij methode 'sleutel': kenmerk van de gebruikte sleutel (oper_login_sleutels)
}
