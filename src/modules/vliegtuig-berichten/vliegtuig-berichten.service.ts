import {HttpException, HttpStatus, Injectable, Logger} from '@nestjs/common';
import {DbService} from "../../database/db-service/db.service";
import {GuidModel, IHeliosService} from "../../core/services/IHeliosService";
import {EventEmitter2} from "@nestjs/event-emitter";
import {DatabaseEvents} from "../../core/helpers/Events";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";

import {Prisma, OperVliegtuigBericht} from "@prisma/client";
import {GetObjectsOperVliegtuigBerichtenRequest} from "./GetObjectsOperVliegtuigBerichtenRequest";
import {GetObjectsOperVliegtuigBerichtenResponse} from "./GetObjectsOperVliegtuigBerichtenResponse";
import {safeStringify} from "../../core/helpers/LogHelper";
import {MaakGetObjectsRequest} from "../../core/helpers/MaakGetObjectsRequest";
import {RegCall} from "../../core/helpers/RegCall";

// bericht inclusief de gerelateerde records, zonder CHAT_BERICHT_JSON
type VliegtuigBerichtMetRelaties = Prisma.OperVliegtuigBerichtGetPayload<{
   omit: {
      CHAT_BERICHT_JSON: true,
   },
   include: {
      Vliegtuig: true,
      GeplaatstDoor: true,
      Journaal: true,
   }
}>;

@Injectable()
export class VliegtuigBerichtenService extends IHeliosService
{
   private readonly logger = new Logger(VliegtuigBerichtenService.name);

   constructor(private readonly dbService: DbService,
               private readonly eventEmitter: EventEmitter2)
   {
      super();
   }

   // haal een enkel object op uit de database op basis van het ID
   async GetObject(id: number): Promise<OperVliegtuigBericht>
   {
      this.logger.verbose(`VliegtuigBerichtenService.GetObject(${safeStringify({id})})`);
      const db = await this.dbService.operVliegtuigBericht.findUnique({
         where: {
            ID: id
         }
      });
      if (!db)
         throw new HttpException(`Vliegtuig bericht record met ID ${id} niet gevonden`, HttpStatus.NOT_FOUND);
      const result = db;
      this.logger.verbose(`VliegtuigBerichtenService.GetObject() => ${safeStringify(result)}`);
      return result;
   }

   // haal objects op uit de database op basis van de query parameters
   async GetObjects(params?: GetObjectsOperVliegtuigBerichtenRequest): Promise<IHeliosGetObjectsResponse<GetObjectsOperVliegtuigBerichtenResponse>>
   {
      this.logger.verbose(`VliegtuigBerichtenService.GetObjects(${safeStringify({params})})`);
      if (params === undefined)
         params = MaakGetObjectsRequest(GetObjectsOperVliegtuigBerichtenRequest, {VERWIJDERD: false});

      // anders dan bij andere modules is een niet opgegeven grens onbeperkt, in plaats van het huidige jaar: de berichten
      // worden juist bewaard om ze na jaren terug te kunnen vinden
      const dtSpanne = params.VanTot(params.DATUM, params.BEGIN_DATUM, params.EIND_DATUM);
      const start = params.DATUM || params.BEGIN_DATUM ? dtSpanne.start : undefined;
      const eind = params.DATUM || params.EIND_DATUM ? dtSpanne.eind : undefined;

      const where: Prisma.OperVliegtuigBerichtWhereInput =
         {
            AND:
               [
                  { ID: params.ID },
                  { VERWIJDERD: params.VERWIJDERD ?? false },
                  { ID: { in: params.IDs }},
                  { OR: params.SELECTIE ? [
                        { BERICHT: { contains: params.SELECTIE }},
                        { GeplaatstDoor: { NAAM: { contains: params.SELECTIE }}},
                        { Vliegtuig: { REGISTRATIE: { contains: params.SELECTIE }}},
                        { Vliegtuig: { CALLSIGN: { contains: params.SELECTIE }}},
                     ] : undefined
                  },
                  { VLIEGTUIG_ID: { in: params.VLIEGTUIG_ID }},
                  { GEPLAATST_DOOR_ID: { in: params.GEPLAATST_DOOR_ID }},
                  { JOURNAAL_ID: { in: params.JOURNAAL_ID }},
                  { THREAD: params.THREAD },
                  { EXT_REF: params.EXT_REF },
                  {
                     DATUM:
                        {
                           gte: start,
                           lte: eind
                        }
                  }
               ]
         };

      let count: number | undefined;
      if (params.MAX !== undefined || params.START !== undefined)
      {
         count = await this.dbService.operVliegtuigBericht.count({ where: where });
      }
      const objs = await this.dbService.operVliegtuigBericht.findMany({
         where: where,
         orderBy: this.SortStringToSortObj<Prisma.OperVliegtuigBerichtOrderByWithRelationInput>(params.SORT ?? "DATUM DESC, ID DESC"),
         take: params.MAX,
         skip: params.START,
         omit: {
            CHAT_BERICHT_JSON: true
         },
         include: {
            Vliegtuig: true,
            GeplaatstDoor: true,
            Journaal: true
         },
      });

      const dataset = await this.MaakGetObjectsResponseDataset(objs);
      const result = this.buildGetObjectsResponse(dataset, count, params.HASH);
      this.logger.verbose(`VliegtuigBerichtenService.GetObjects() => ${safeStringify(result)}`);
      return result;
   }

   async AddObject(data: Prisma.OperVliegtuigBerichtUncheckedCreateInput, actorId: number): Promise<OperVliegtuigBericht>
   {
      this.logger.verbose(`VliegtuigBerichtenService.AddObject(${safeStringify({data})})`);
      await this.checkUniek(data.EXT_REF);

      const obj = await this.dbService.operVliegtuigBericht.create({
         data: data
      });

      this.eventEmitter.emit(DatabaseEvents.Created, this.constructor.name, obj.ID, this.zonderJson(data), this.zonderJson(obj), actorId);
      const result = obj;
      this.logger.verbose(`VliegtuigBerichtenService.AddObject() => ${safeStringify(result)}`);
      return result;
   }

   async UpdateObject(id: number, data: Prisma.OperVliegtuigBerichtUncheckedUpdateInput, actorId: number): Promise<OperVliegtuigBericht>
   {
      this.logger.verbose(`VliegtuigBerichtenService.UpdateObject(${safeStringify({id, data})})`);
      const db = await this.GetObject(id);
      if (data.EXT_REF !== undefined)
         await this.checkUniek(data.EXT_REF as string, id);

      const obj = await this.dbService.operVliegtuigBericht.update({
         where: {
            ID: id
         },
         data: data
      });
      this.eventEmitter.emit(DatabaseEvents.Updated, this.constructor.name, id, this.zonderJson(db), this.zonderJson(data), this.zonderJson(obj), actorId);
      const result = obj;
      this.logger.verbose(`VliegtuigBerichtenService.UpdateObject() => ${safeStringify(result)}`);
      return result;
   }

   async RemoveObject(id: number, actorId: number): Promise<void>
   {
      this.logger.verbose(`VliegtuigBerichtenService.RemoveObject(${safeStringify({id, actorId})})`);
      const db = await this.GetObject(id);
      if (!db.VERWIJDERD) {
         throw new HttpException(`Record moet eerst gemarkeerd worden als verwijderd (VERWIJDERD) voordat het permanent verwijderd kan worden`, HttpStatus.METHOD_NOT_ALLOWED);
      }
      await this.dbService.operVliegtuigBericht.delete({
         where: {
            ID: id
         }
      });
      this.eventEmitter.emit(DatabaseEvents.Removed, this.constructor.name, id, this.zonderJson(db), actorId);
   }

   // maak de dataset voor de GetObjects response, inclusief de relaties met andere tabellen
   private async MaakGetObjectsResponseDataset(objs: VliegtuigBerichtMetRelaties[]): Promise<GetObjectsOperVliegtuigBerichtenResponse[]>
   {
      this.logger.verbose(`VliegtuigBerichtenService.MaakGetObjectsResponseDataset(${safeStringify({objs})})`);
      const result = objs.map((obj) => {
         const {Vliegtuig: vliegtuig, GeplaatstDoor: geplaatstDoor, Journaal: journaal, ...bericht} = obj;

         return {
            ...bericht,
            REG_CALL: RegCall(vliegtuig.REGISTRATIE, vliegtuig.CALLSIGN),
            GEPLAATST_DOOR: geplaatstDoor?.NAAM ?? null,
            JOURNAAL_TITEL: journaal?.TITEL ?? null,
         } as GetObjectsOperVliegtuigBerichtenResponse
      });
      this.logger.verbose(`VliegtuigBerichtenService.MaakGetObjectsResponseDataset() => ${safeStringify(result)}`);
      return result;
   }

   // Google kan hetzelfde bericht vaker afleveren: een bericht staat maar een keer in de tabel, ook als het bestaande
   // record verwijderd is
   private async checkUniek(extRef: string, uitgezonderdId?: number): Promise<void>
   {
      const bestaand = await this.dbService.operVliegtuigBericht.findUnique({
         where: {EXT_REF: extRef},
         select: {ID: true}
      });
      if (bestaand && bestaand.ID !== uitgezonderdId)
         throw new HttpException(`Bericht met EXT_REF ${extRef} bestaat al (ID ${bestaand.ID})`, HttpStatus.CONFLICT);
   }

   // CHAT_BERICHT_JSON gaat niet mee naar audit en MQTT: het kan te groot zijn voor de velden van de audit tabel (64 kB)
   private zonderJson<T extends {CHAT_BERICHT_JSON?: unknown}>(record: T): Omit<T, 'CHAT_BERICHT_JSON'>
   {
      const kopie = {...record};
      delete kopie.CHAT_BERICHT_JSON;
      return kopie;
   }

   // de eigen tabel, voor het omzetten van een GUID naar het ID (zie IHeliosService.Guid2Id)
   protected guidModel(): GuidModel
   {
      return this.dbService.operVliegtuigBericht;
   }
}
