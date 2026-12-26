import {PrismaClient} from '@prisma/client';
import {readFileSync} from 'fs';
import {LidType} from '../../core/enums/LidType';
import {leesPubliekeSleutel, maakSleutelpaar, sleutelId} from './systeem-sleutel';

// Beheer van de sleutels waarmee systeem accounts (koppelingen) inloggen. Bewust geen endpoint: wie een sleutel kan
// toevoegen, kan als koppeling inloggen, dus daar is toegang tot de server voor nodig.
//
//    docker exec <container> sleutel maak helios-sync > helios-sleutel.pem
//
// Dit script staat los van NestJS (anders starten ook de schedulers) en leest daarom zelf het account uit ref_leden.

export const MAX_SLEUTELS = 2;         // per account: de huidige en, tijdens het vervangen, de nieuwe
const MIN_KID = 8;                     // zoveel tekens van het kenmerk zijn minimaal nodig om een sleutel in te trekken

const GEBRUIK = `Gebruik:
  sleutel maak <inlognaam> [omschrijving]        nieuw sleutelpaar; de privésleutel komt op stdout en wordt niet bewaard
  sleutel toevoegen <inlognaam> [omschrijving]   publieke sleutel (PEM) van stdin registreren
  sleutel lijst                                  alle sleutels: eerst de ingetrokken, daarna de actieve
  sleutel intrekken <kenmerk>                    sleutel intrekken (minimaal de eerste ${MIN_KID} tekens), werkt direct
  sleutel opruimen                               alle ingetrokken sleutels definitief verwijderen`;

export interface Omgeving {
   prisma: Pick<PrismaClient, 'refLid' | 'authSleutel'>;
   leesInvoer: () => string;
   uitvoer: (tekst: string) => void;      // stdout: alleen het resultaat
   melding: (tekst: string) => void;      // stderr
}

export async function voerUit(args: string[], omgeving: Omgeving): Promise<void>
{
   const [opdracht, doel, ...rest] = args;
   const omschrijving = rest.join(' ').trim().slice(0, 100) || null;

   if (opdracht === 'lijst')
      return lijst(omgeving);
   if (opdracht === 'maak' && doel)
   {
      const paar = maakSleutelpaar();
      await registreer(omgeving, doel, paar.publiek, omschrijving);
      return omgeving.uitvoer(paar.prive);
   }
   if (opdracht === 'toevoegen' && doel)
      return registreer(omgeving, doel, omgeving.leesInvoer(), omschrijving);
   if (opdracht === 'intrekken' && doel)
      return intrekken(omgeving, doel);
   if (opdracht === 'opruimen' && !doel)
      return opruimen(omgeving);
   throw new Error(GEBRUIK);
}

async function registreer({prisma, melding}: Omgeving, inlognaam: string, pem: string, omschrijving: string | null): Promise<void>
{
   const publiek = leesPubliekeSleutel(pem);
   const leden = await prisma.refLid.findMany({
      where: {INLOGNAAM: inlognaam, VERWIJDERD: false},
      select: {ID: true, LIDTYPE_ID: true},
   });
   if (leden.length !== 1)
      throw new Error(`Geen (uniek) account met inlognaam ${inlognaam}`);
   if (leden[0].LIDTYPE_ID !== LidType.SysteemAccount)
      throw new Error(`${inlognaam} heeft niet het lidtype Systeem account (${LidType.SysteemAccount})`);

   const actief = await prisma.authSleutel.count({where: {LID_ID: leden[0].ID, VERWIJDERD: false}});
   if (actief >= MAX_SLEUTELS)
      throw new Error(`${inlognaam} heeft al ${actief} sleutels, trek er eerst een in (sleutel lijst, sleutel intrekken)`);

   const kid = sleutelId(publiek);
   await prisma.authSleutel.create({
      data: {
         LID_ID: leden[0].ID,
         KID: kid,
         PUBLIEKE_SLEUTEL: publiek.export({type: 'spki', format: 'pem'}).toString(),
         OMSCHRIJVING: omschrijving,
      }
   });
   melding(`Sleutel ${kid.slice(0, 12)} geregistreerd voor ${inlognaam}`);
}

async function lijst({prisma, uitvoer}: Omgeving): Promise<void>
{
   const sleutels = await prisma.authSleutel.findMany({
      include: {RefLid: {select: {INLOGNAAM: true}}},
      orderBy: [{LID_ID: 'asc'}, {ID: 'asc'}],
   });
   const regel = (s: typeof sleutels[number]) => [
      s.KID.slice(0, 12),
      (s.RefLid.INLOGNAAM ?? `lid ${s.LID_ID}`).padEnd(20),
      (s.VERWIJDERD ? 'ingetrokken' : 'actief').padEnd(11),
      `laatst gebruikt ${s.LAATST_GEBRUIKT?.toISOString() ?? 'nooit'}`,
      s.OMSCHRIJVING ?? '',
   ].join('  ').trimEnd();
   // eerst de ingetrokken sleutels, dan een lege regel, dan de actieve: die staan zo onderaan, bij de prompt
   const groepen = [sleutels.filter(s => s.VERWIJDERD), sleutels.filter(s => !s.VERWIJDERD)].filter(g => g.length > 0);
   uitvoer((groepen.map(g => g.map(regel).join('\n')).join('\n\n') || 'Geen sleutels') + '\n');
}

async function intrekken({prisma, melding}: Omgeving, kenmerk: string): Promise<void>
{
   if (!new RegExp(`^[0-9a-f]{${MIN_KID},64}$`).test(kenmerk))
      throw new Error(`Geef minimaal ${MIN_KID} tekens van het kenmerk, zie sleutel lijst`);
   const sleutels = await prisma.authSleutel.findMany({where: {KID: {startsWith: kenmerk}}});
   if (sleutels.length === 0)
      throw new Error(`Sleutel ${kenmerk} niet gevonden, zie sleutel lijst`);
   const actief = sleutels.filter(s => !s.VERWIJDERD);
   if (actief.length === 0)
      throw new Error(`Sleutel ${kenmerk} is al ingetrokken`);
   if (actief.length > 1)
      throw new Error(`Er zijn ${actief.length} actieve sleutels die beginnen met ${kenmerk}, geef meer tekens van het kenmerk`);
   await prisma.authSleutel.update({where: {ID: actief[0].ID}, data: {VERWIJDERD: true}});
   melding(`Sleutel ${actief[0].KID.slice(0, 12)} ingetrokken`);
}

// Fysiek verwijderen, anders dan intrekken. Een onbekende sleutel wordt net zo geweigerd als een ingetrokken sleutel
async function opruimen({prisma, melding}: Omgeving): Promise<void>
{
   const {count} = await prisma.authSleutel.deleteMany({where: {VERWIJDERD: true}});
   melding(count === 0 ? 'Geen ingetrokken sleutels' : `${count} ingetrokken ${count === 1 ? 'sleutel' : 'sleutels'} verwijderd`);
}

async function start(): Promise<void>
{
   const prisma = new PrismaClient();
   try
   {
      await voerUit(process.argv.slice(2), {
         prisma,
         leesInvoer: () => readFileSync(0, 'utf8'),
         uitvoer: tekst => process.stdout.write(tekst),
         melding: tekst => console.error(tekst),
      });
   }
   catch (e)
   {
      console.error((e as Error).message);
      process.exitCode = 1;
   }
   finally
   {
      await prisma.$disconnect();
   }
}

if (require.main === module)
   void start();
