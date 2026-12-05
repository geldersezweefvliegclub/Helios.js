import {HttpException, HttpStatus, Injectable, Logger} from '@nestjs/common';
import {DbService} from "../../database/db-service/db.service";
import {GuidModel, IHeliosService} from "../../core/services/IHeliosService";
import {EventEmitter2} from "@nestjs/event-emitter";
import {DatabaseEvents} from "../../core/helpers/Events";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";

import {Prisma, OperBrandstof} from '@prisma/client';
import {GetObjectsOperBrandstofRequest} from "./GetObjectsOperBrandstofRequest";
import {GetObjectsOperBrandstofResponse} from "./GetObjectsOperBrandstofResponse";
import {CreateOperBrandstofDto} from "../../generated/nestjs-dto/create-operBrandstof.dto";
import {UpdateOperBrandstofDto} from "../../generated/nestjs-dto/update-operBrandstof.dto";
import {LedenService} from "../leden/leden.service";
import {safeStringify} from "../../core/helpers/LogHelper";
import {MaakGetObjectsRequest} from "../../core/helpers/MaakGetObjectsRequest";
import {toDateOnly} from "../../core/helpers/TimeDate";

// brandstof record inclusief de relatie met BrandstofType, zodat we de omschrijving van het brandstoftype kunnen ophalen
type BrandstofMetRelaties = Prisma.OperBrandstofGetPayload<{
   include: {
      BrandstofType: true,
   }
}>;

@Injectable()
export class BrandstofService extends IHeliosService
{
   private readonly logger = new Logger(BrandstofService.name);

   constructor(private readonly dbService: DbService,
               private readonly eventEmitter: EventEmitter2,
               private readonly ledenService: LedenService)
   {
      super();
   }

   // haal een enkel object op uit de database op basis van het ID
   async GetObject(id: number): Promise<OperBrandstof>
   {
      this.logger.verbose(`BrandstofService.GetObject(${safeStringify({id})})`);
      const db = await this.dbService.operBrandstof.findUnique({
         where: {
            ID: id
         }
      });
      if (!db)
         throw new HttpException(`Brandstof record met ID ${id} niet gevonden`, HttpStatus.NOT_FOUND);
      const result = db;
      this.logger.verbose(`BrandstofService.GetObject() => ${safeStringify(result)}`);
      return result;
   }

   // haal objects op uit de database op basis van de query parameters
   async GetObjects(params?: GetObjectsOperBrandstofRequest): Promise<IHeliosGetObjectsResponse<GetObjectsOperBrandstofResponse>>
   {
      this.logger.verbose(`BrandstofService.GetObjects(${safeStringify({params})})`);
      if (params === undefined)
         params = MaakGetObjectsRequest(GetObjectsOperBrandstofRequest, {VERWIJDERD: false});
      const where: Prisma.OperBrandstofWhereInput =
         {
            AND:
               [
                  { ID: params.ID},
                  { VERWIJDERD: params.VERWIJDERD ?? false},
                  { ID: { in: params.IDs }}
               ]
         }
      let count: number | undefined;
      if (params.MAX !== undefined || params.START !== undefined)
      {
         count = await this.dbService.operBrandstof.count({where: where});
      }
      const objs = await this.dbService.operBrandstof.findMany({
         where: where,
         orderBy: this.SortStringToSortObj<Prisma.OperBrandstofOrderByWithRelationInput>(params.SORT ?? "TIJDSTIP DESC"),
         take: params.MAX,
         skip: params.START,
         include: {
            BrandstofType: true
         }
      });

      const dataset = await this.MaakGetObjectsResponseDataset(objs);
      const result = this.buildGetObjectsResponse(dataset, count, params.HASH);
      this.logger.verbose(`BrandstofService.GetObjects() => ${safeStringify(result)}`);
      return result;
   }

   async AddObject(data: CreateOperBrandstofDto, actorId: number): Promise<OperBrandstof>
   {
      this.logger.verbose(`BrandstofService.AddObject(${safeStringify({data})})`);
      const lid = await this.ledenService.GetObject(data.LID_ID);
      if (!lid)
         throw new HttpException(`Lid with ID ${data.LID_ID} not found`, HttpStatus.NOT_FOUND);

      // verwijder BRANDSTOF_TYPE_ID en LID_ID uit de data
      // en voeg ze toe aan de BrandstofType, RefLid property
      const {BRANDSTOF_TYPE_ID, LID_ID, ...rest} = data;
      const connect = (id?: number) => id ? {connect: {ID: id}} : undefined;
      const insertData: Prisma.OperBrandstofCreateInput = {
         ...rest,
         BrandstofType: connect(BRANDSTOF_TYPE_ID),
         RefLid: connect(LID_ID),
         NAAM: lid.NAAM,
      };

      const obj = await this.dbService.operBrandstof.create({
         data: insertData
      });

      this.eventEmitter.emit(DatabaseEvents.Created, this.constructor.name, obj.ID, insertData, obj, actorId);
      this.logger.verbose(`BrandstofService.AddObject() => ${safeStringify(obj)}`);
      return obj;
   }

   async UpdateObject(id: number, data: UpdateOperBrandstofDto | Prisma.OperBrandstofUpdateInput, actorId: number): Promise<OperBrandstof>
   {
      this.logger.verbose(`BrandstofService.UpdateObject(${safeStringify({id, data})})`);
      const db = await this.GetObject(id);

      let updateData: Prisma.OperBrandstofUpdateInput = data as Prisma.OperBrandstofUpdateInput;
      if ('LID_ID' in data)
      {
         const lid = await this.ledenService.GetObject(data.LID_ID);
         if (!lid)
            throw new HttpException(`Lid with ID ${data.LID_ID} not found`, HttpStatus.NOT_FOUND);

         // verwijder BRANDSTOF_TYPE_ID en LID_ID uit de data
         // en voeg ze toe aan de BrandstofType, RefLid property
         const {BRANDSTOF_TYPE_ID, LID_ID, ...rest} = data;
         updateData = {
            ...rest,
            BrandstofType: (BRANDSTOF_TYPE_ID !== undefined) ? {connect: {ID: BRANDSTOF_TYPE_ID}} : undefined,
            RefLid: LID_ID ? {connect: {ID: LID_ID}} : undefined,
            NAAM: lid.NAAM,
         };
      }

      const obj = await this.dbService.operBrandstof.update({
         where: {
            ID: id
         },
         data: updateData
      });
      this.eventEmitter.emit(DatabaseEvents.Updated, this.constructor.name, id,  db, updateData, obj, actorId);
      this.logger.verbose(`BrandstofService.UpdateObject() => ${safeStringify(obj)}`);
      return obj;
   }

   async RemoveObject(id: number, actorId: number): Promise<void>
   {
      this.logger.verbose(`BrandstofService.RemoveObject(${safeStringify({id, actorId})})`);
      const db = await this.GetObject(id);
      if (!db.VERWIJDERD) {
         throw new HttpException(`Record moet eerst gemarkeerd worden als verwijderd (VERWIJDERD) voordat het permanent verwijderd kan worden`, HttpStatus.METHOD_NOT_ALLOWED);
      }
      await this.dbService.operBrandstof.delete({
         where: {
            ID: id
         }
      });
      this.eventEmitter.emit(DatabaseEvents.Removed, this.constructor.name, id, db, actorId);
   }

   // maak de dataset voor de GetObjects response, inclusief de relaties met andere tabellen
   private async MaakGetObjectsResponseDataset(objs: BrandstofMetRelaties[]): Promise<GetObjectsOperBrandstofResponse[]>
   {
      this.logger.verbose(`BrandstofService.MaakGetObjectsResponseDataset(${safeStringify({objs})})`);
      const result = objs.map((obj) => {
         const {BrandstofType: brandstofType, ...brandstof} = obj;

         return {
            ...brandstof,
            TIJDSTIP: toDateOnly(brandstof.TIJDSTIP) as unknown as Date,
            BRANDSTOF_TYPE: brandstofType?.OMSCHRIJVING ?? null,
         } as GetObjectsOperBrandstofResponse
      });
      this.logger.verbose(`BrandstofService.MaakGetObjectsResponseDataset() => ${safeStringify(result)}`);
      return result;
   }

   // de eigen tabel, voor het omzetten van een GUID naar het ID (zie IHeliosService.IdVanGuid)
   protected guidModel(): GuidModel
   {
      return this.dbService.operBrandstof;
   }
}
