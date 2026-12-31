// RefType records met GROEP = TypesGroep.Lidmaatschap (ref_types.GROEP = 6)
export enum LidType
{
   Student = 600,
   Erelid = 601,
   Lid = 602,
   Jeugdlid = 603,
   PrivateOwner = 604,
   Veteraan = 605,
   Donateur = 606,
   Zusterclub = 607,
   Rittenkaart = 608,
   NieuwLid = 609,
   Oprotkabel = 610,
   Cursist = 611,
   Penningmeester = 612,
   SysteemAccount = 613,
   Starttoren = 614,
   Wachtlijst = 620,
   DDWV = 625,
   SVSSleepvlieger = 4144,
}

// Leden van de club: hun Google account heeft altijd een licentie (GOOGLE_LICENTIE)
export const LEDEN_LIDTYPES: ReadonlySet<number> = new Set([
   LidType.Student,
   LidType.Erelid,
   LidType.Lid,
   LidType.Jeugdlid,
   LidType.PrivateOwner,
   LidType.Veteraan,
]);

// LidTypes die een Google account krijgen en daarmee mogen inloggen. Een systeem account logt in met een sleutel, alle
// andere lidtypes (zusterclub, rittenkaart, cursist, wachtlijst, ...) kunnen niet inloggen.
// Gelijk houden met GOOGLE_LIDTYPE_GROEP in helios-sync (src/google/google.lidtypes.ts) en Pegasus (lid-editor)
export const GOOGLE_LIDTYPES: ReadonlySet<number> = new Set([
   ...LEDEN_LIDTYPES,
   LidType.Donateur,
   LidType.Starttoren,
   LidType.DDWV,
]);

// Alleen leden en donateurs kunnen een Google licentie hebben: leden altijd, bij een donateur kiest de beheerder (undefined).
// Voor alle andere lidtypes, en zonder Google account (GMAIL niet ingevuld), staat GOOGLE_LICENTIE altijd uit
export function vasteGoogleLicentie(lidtypeId: number, gmail: string | null | undefined): boolean | undefined
{
   if (!gmail?.trim())
      return false;
   if (LEDEN_LIDTYPES.has(lidtypeId))
      return true;
   return lidtypeId === LidType.Donateur ? undefined : false;
}
