// Hoe het lid ingelogd is: met Google, of een systeem account met zijn sleutel (Login/Systeem)
export type LoginMethode = 'google' | 'sleutel';

export interface TokenPayload {
  LidID: string;
  jti?: string;              // alleen in het refresh token: verwijst naar het record in oper_login
  methode?: LoginMethode;    // een token zonder methode, of van een oude wachtwoord login ('lokaal'), wordt geweigerd
  kid?: string;              // alleen bij methode 'sleutel': kenmerk van de gebruikte sleutel (oper_login_sleutels)
}
