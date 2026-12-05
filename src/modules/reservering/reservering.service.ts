import {HttpException, HttpStatus, Injectable, Logger} from '@nestjs/common';
import {DbService} from "../../database/db-service/db.service";
import {GuidModel, IHeliosService} from "../../core/services/IHeliosService";
import {EventEmitter2} from "@nestjs/event-emitter";
import {DatabaseEvents} from "../../core/helpers/Events";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";

import {Prisma, OperReservering, RefLid} from "@prisma/client";
import {GetObjectsOperReserveringRequest} from "./GetObjectsOperReserveringRequest";
import {GetObjectsOperReserveringResponse} from "./GetObjectsOperReserveringResponse";
import {CreateOperReserveringDto} from "../../generated/nestjs-dto/create-operReservering.dto";
import {UpdateOperReserveringDto} from "../../generated/nestjs-dto/update-operReservering.dto";
import {safeStringify} from "../../core/helpers/LogHelper";
import {MaakGetObjectsRequest} from "../../core/helpers/MaakGetObjectsRequest";
import {DatumZonderTijd, toDateOnly} from "../../core/helpers/TimeDate";
import {RegCall} from "../../core/helpers/RegCall";

// reservering record inclusief de relaties die de PHP reservering_view samenvoegt
type ReserveringMetRelaties = Prisma.OperReserveringGetPayload<{
   include: {
      RefLid: true,
      RefVliegtuig: true,
   }
}>;

@Injectable()
export class ReserveringService extends IHeliosService
{
   private readonly logger = new Logger(ReserveringService.name);

   constructor(private readonly dbService: DbService,
               private readonly eventEmitter: EventEmitter2)
   {
      super();
   }

   // haal een enkel object op uit de database op basis van het ID
   async GetObject(id: number): Promise<OperReservering>
   {
      this.logger.verbose(`ReserveringService.GetObject(${safeStringify({id})})`);
      // Net als in de PHP implementatie wordt hier de ruwe tabel gebruikt, niet de reservering_view.
      const db = await this.dbService.operReservering.findUnique({
         where: {
            ID: id
         },
      });

      if (!db)
         throw new HttpException(`Reservering record met ID ${id} niet gevonden`, HttpStatus.NOT_FOUND);
      const result = db;
      this.logger.verbose(`ReserveringService.GetObject() => ${safeStringify(result)}`);
      return result;
   }

   // Er mag maar een reservering per DATUM+VLIEGTUIG_ID bestaan, zie GetObjectByDetails() in class.Reservering.inc.php
   async GetObjectByDetails(datum: Date, vliegtuigId: number, uitgezonderdId?: number): Promise<OperReservering | null>
   {
      this.logger.verbose(`ReserveringService.GetObjectByDetails(${safeStringify({datum, vliegtuigId, uitgezonderdId})})`);
      const result = await this.dbService.operReservering.findFirst({
         where: {
            DATUM: datum,
            VLIEGTUIG_ID: vliegtuigId,
            VERWIJDERD: false,
            ID: uitgezonderdId ? { not: uitgezonderdId } : undefined
         }
      });
      this.logger.verbose(`ReserveringService.GetObjectByDetails() => ${safeStringify(result)}`);
      return result;
   }

   // haal objects op uit de database op basis van de query parameters
   async GetObjects(params?: GetObjectsOperReserveringRequest): Promise<IHeliosGetObjectsResponse<GetObjectsOperReserveringResponse>>
   {
      this.logger.verbose(`ReserveringService.GetObjects(${safeStringify({params})})`);
      if (params === undefined)
         params = MaakGetObjectsRequest(GetObjectsOperReserveringRequest, {VERWIJDERD: false});
      const dtSpanne = params.VanTot(params.DATUM, params.BEGIN_DATUM, params.EIND_DATUM);
      const where: Prisma.OperReserveringWhereInput =
         {
            AND:
               [
                  { ID: params.ID},
                  { VERWIJDERD: params.VERWIJDERD ?? false},
                  { ID: { in: params.IDs }},
                  { LID_ID: params.LID_ID },
                  { VLIEGTUIG_ID: params.VLIEGTUIG_ID },
                  {
                     DATUM:
                        {
                           gte: dtSpanne.start,
                           lte: dtSpanne.eind
                        }
                  }
               ]
         }
      let count: number | undefined;
      if (params.MAX !== undefined || params.START !== undefined)
      {
         count = await this.dbService.operReservering.count({where: where});
      }
      // reservering_view sorteert op DATUM, VOLGORDE, maar VOLGORDE bestaat niet als kolom op oper_reservering
      const objs = await this.dbService.operReservering.findMany({
         where: where,
         orderBy: this.SortStringToSortObj<Prisma.OperReserveringOrderByWithRelationInput>(params.SORT ?? "DATUM"),
         take: params.MAX,
         skip: params.START,
         include: {
            RefLid: true,
            RefVliegtuig: true,
         }
      });

      const dataset = await this.MaakGetObjectsResponseDataset(objs);
      const result = this.buildGetObjectsResponse(dataset, count, params.HASH);
      this.logger.verbose(`ReserveringService.GetObjects() => ${safeStringify(result)}`);
      return result;
   }

   async AddObject(data: CreateOperReserveringDto, user: RefLid): Promise<OperReservering>
   {
      this.logger.verbose(`ReserveringService.AddObject(${safeStringify({data, user})})`);
      const datum = data.DATUM as Date;
      // per DATUM+VLIEGTUIG_ID mag er maar een reservering bestaan
      const bestaand = await this.GetObjectByDetails(datum, data.VLIEGTUIG_ID);
      if (bestaand)
         throw new HttpException("Er bestaat al een reservering voor dit vliegtuig op deze datum", HttpStatus.CONFLICT);

      const {LID_ID, VLIEGTUIG_ID, ...rest} = data;
      const insertData: Prisma.OperReserveringCreateInput = {
         ...rest,
         DATUM: datum,
         RefLid: {connect: {ID: LID_ID}},
         RefVliegtuig: {connect: {ID: VLIEGTUIG_ID}},
         INGEVOERD_ID: user.ID,
      };

      const obj = await this.dbService.operReservering.create({
         data: insertData
      });

      this.eventEmitter.emit(DatabaseEvents.Created, this.constructor.name, obj.ID, insertData, obj, user.ID);
      this.logger.verbose(`ReserveringService.AddObject() => ${safeStringify(obj)}`);
      return obj;
   }

   async UpdateObject(id: number, data: UpdateOperReserveringDto | Prisma.OperReserveringUncheckedUpdateInput, actorId: number): Promise<OperReservering>
   {
      this.logger.verbose(`ReserveringService.UpdateObject(${safeStringify({id, data})})`);
      const update = data as Prisma.OperReserveringUncheckedUpdateInput;

      const db = await this.GetObject(id);

      // zelfde uniciteitsregel als bij AddObject: per DATUM+VLIEGTUIG_ID mag maar 1 actieve reservering
      // bestaan - anders zou een UpdateObject of RestoreObject (die via UpdateObject loopt) een dubbele boeking
      // kunnen maken. Een record dat na de update verwijderd is (DeleteObject) telt niet mee.
      const nieuwVerwijderd = update.VERWIJDERD !== undefined ? update.VERWIJDERD as boolean : db.VERWIJDERD;
      if (!nieuwVerwijderd)
      {
         const nieuweDatum = update.DATUM !== undefined ? update.DATUM as Date : db.DATUM;
         const nieuwVliegtuigId = update.VLIEGTUIG_ID !== undefined ? update.VLIEGTUIG_ID as number : db.VLIEGTUIG_ID;
         const bestaand = await this.GetObjectByDetails(nieuweDatum, nieuwVliegtuigId, id);
         if (bestaand)
            throw new HttpException("Er bestaat al een reservering voor dit vliegtuig op deze datum", HttpStatus.CONFLICT);
      }

      const obj = await this.dbService.operReservering.update({
         where: {
            ID: id
         },
         data: update
      });
      this.eventEmitter.emit(DatabaseEvents.Updated, this.constructor.name, id, db, data, obj, actorId);
      this.logger.verbose(`ReserveringService.UpdateObject() => ${safeStringify(obj)}`);
      return obj;
   }

   async RemoveObject(id: number, actorId: number): Promise<void>
   {
      this.logger.verbose(`ReserveringService.RemoveObject(${safeStringify({id, actorId})})`);
      const db = await this.GetObject(id);
      if (!db.VERWIJDERD) {
         throw new HttpException(`Record moet eerst gemarkeerd worden als verwijderd (VERWIJDERD) voordat het permanent verwijderd kan worden`, HttpStatus.METHOD_NOT_ALLOWED);
      }
      await this.dbService.operReservering.delete({
         where: {
            ID: id
         }
      });
      this.eventEmitter.emit(DatabaseEvents.Removed, this.constructor.name, id, db, actorId);
   }

   // mag deze gebruiker nog een vliegtuig reserveren? Er mag maar één reservering open staan (een datum na vandaag).
   // Enkel reserveringen die de gebruiker zelf heeft ingevoerd voor zichzelf tellen mee, zie magNogReserveren() in
   // class.Reservering.inc.php. Anders dan PHP zonder grens op 31 december: reserveren kan 2 maanden vooruit, dus over
   // de jaarwisseling heen. uitgezonderdId: deze reservering niet meetellen (bij het verzetten van de eigen reservering)
   async MagNogReserveren(lidId: number, uitgezonderdId?: number): Promise<boolean>
   {
      this.logger.verbose(`ReserveringService.MagNogReserveren(${safeStringify({lidId, uitgezonderdId})})`);
      // DATUM staat als UTC middernacht in de database, vandaag dus ook zo (DatumZonderTijd), anders telt vandaag mee
      const vandaag = DatumZonderTijd(new Date());

      const aantal = await this.dbService.operReservering.count({
         where: {
            LID_ID: lidId,
            INGEVOERD_ID: lidId,
            DATUM: {gt: vandaag},
            VERWIJDERD: false,
            ID: uitgezonderdId !== undefined ? {not: uitgezonderdId} : undefined,
         }
      });
      const result = aantal === 0;
      this.logger.verbose(`ReserveringService.MagNogReserveren() => ${safeStringify(result)}`);
      return result;
   }

   // maak de dataset voor de GetObjects response, inclusief de relaties met andere tabellen. INGEVOERD_ID heeft geen Prisma relatie (enkel een
   // los ID veld), daarom wordt de naam van de invoerder via een aparte gebatchte RefLid lookup opgehaald.
   private async MaakGetObjectsResponseDataset(objs: ReserveringMetRelaties[]): Promise<GetObjectsOperReserveringResponse[]>
   {
      this.logger.verbose(`ReserveringService.MaakGetObjectsResponseDataset(${safeStringify({objs})})`);
      if (objs.length === 0)
      {
         const result: GetObjectsOperReserveringResponse[] = [];
         this.logger.verbose(`ReserveringService.MaakGetObjectsResponseDataset() => ${safeStringify(result)}`);
         return result;
      }

      const ingevoerdIds = [...new Set(objs.map(obj => obj.INGEVOERD_ID))];
      const invoerders = await this.dbService.refLid.findMany({where: {ID: {in: ingevoerdIds}}});
      const invoerderPerId = new Map<number, RefLid>(invoerders.map(lid => [lid.ID, lid]));

      const result = objs.map(obj =>
      {
         const {RefLid: lid, RefVliegtuig: vliegtuig, ...reservering} = obj;
         return {
            ...reservering,
            DATUM: toDateOnly(reservering.DATUM) as unknown as Date,
            NAAM: lid.NAAM,
            PRIVACY: lid.PRIVACY,
            INGEVOERD_DOOR: invoerderPerId.get(obj.INGEVOERD_ID)?.NAAM,
            REGISTRATIE: vliegtuig.REGISTRATIE,
            CALLSIGN: vliegtuig.CALLSIGN,
            REG_CALL: RegCall(vliegtuig.REGISTRATIE, vliegtuig.CALLSIGN),
         } as GetObjectsOperReserveringResponse;
      });
      this.logger.verbose(`ReserveringService.MaakGetObjectsResponseDataset() => ${safeStringify(result)}`);
      return result;
   }

   // de eigen tabel, voor het omzetten van een GUID naar het ID (zie IHeliosService.IdVanGuid)
   protected guidModel(): GuidModel
   {
      return this.dbService.operReservering;
   }
}