import {IHeliosGetObjectsResponse} from "../DTO/IHeliosGetObjectsResponse";
import {crc32} from "js-crc";
import {HttpException, HttpStatus} from "@nestjs/common";
import {isUUID} from "class-validator";

// Het deel van een Prisma model (bv. dbService.refVliegtuig) dat nodig is om een GUID om te zetten naar het ID
export interface GuidModel
{
   findUnique(args: {where: {GUID: string}, select: {ID: true}}): Promise<{ID: number} | null>;
   findMany(args: {where: {GUID: {in: string[]}}, select: {ID: true}}): Promise<{ID: number}[]>;
}

export abstract class IHeliosService
{
   // Het Prisma model van de eigen tabel, voor IdVanGuid() en GuidsNaarIds()
   protected abstract guidModel(): GuidModel;

   // De API adresseert een record met zijn GUID; intern werken de services met het ID. Geeft het ID van het record
   // met deze GUID: 400 als de GUID ontbreekt of geen GUID is, 404 als er geen record met deze GUID is
   async IdVanGuid(guid: string | null | undefined): Promise<number>
   {
      if (!guid)
         throw new HttpException("GUID ontbreekt", HttpStatus.BAD_REQUEST);
      if (!isUUID(guid))
         throw new HttpException(`Ongeldige GUID ${guid}`, HttpStatus.BAD_REQUEST);

      const record = await this.guidModel().findUnique({where: {GUID: guid}, select: {ID: true}});
      if (!record)
         throw new HttpException(`Record met GUID ${guid} niet gevonden`, HttpStatus.NOT_FOUND);
      return record.ID;
   }

   // Als IdVanGuid(), maar een ontbrekende GUID is geen fout: dan undefined (voor optionele parameters)
   async OptioneelIdVanGuid(guid: string | null | undefined): Promise<number | undefined>
   {
      return guid ? this.IdVanGuid(guid) : undefined;
   }

   // De IDs van een lijst GUIDs (bijv. een CSV filter). Onbekende GUIDs worden overgeslagen; undefined blijft undefined
   async IdsVanGuids(guids: string[] | null | undefined): Promise<number[] | undefined>
   {
      if (!guids)
         return undefined;
      const records = await this.guidModel().findMany({where: {GUID: {in: guids}}, select: {ID: true}});
      return records.map(r => r.ID);
   }

   // Zet de GUID en GUIDs van een GetObjects verzoek om naar ID en IDs, zodat de service zoals altijd op ID filtert.
   // Een onbekende GUID is geen fout: er komen dan geen records terug
   async GuidsNaarIds<T extends {GUID?: string, GUIDs?: string[], ID?: number, IDs?: number[]}>(params: T): Promise<T>
   {
      if (params.GUID !== undefined)
      {
         const record = await this.guidModel().findUnique({where: {GUID: params.GUID}, select: {ID: true}});
         params.ID = record?.ID ?? 0;         // 0 bestaat niet: geen resultaat
         delete params.GUID;
      }
      if (params.GUIDs !== undefined && params.GUIDs !== null)
      {
         const records = await this.guidModel().findMany({where: {GUID: {in: params.GUIDs}}, select: {ID: true}});
         params.IDs = records.map(r => r.ID);
         delete params.GUIDs;
      }
      return params;
   }

   // Het output formaat van de GetObjects call
   protected buildGetObjectsResponse<Type>(objects: Type[], count = undefined, hash: string = undefined): IHeliosGetObjectsResponse<Type>
   {
      const response = {
         dataset: objects,
         totaal: count ? count : objects.length,      // als count niet is opgegeven, geef de lengte van de array terug
         hash: crc32(JSON.stringify(objects))
      } as IHeliosGetObjectsResponse<Type>

      if ((response.hash === hash) && (hash !== undefined)) {
         throw new HttpException("Data is ongewijzigd", HttpStatus.NOT_MODIFIED);
      }

      return response;
   }

   // Zet een string zoals "field1 asc, field2 desc" om naar een array van objects zoals [{field1: "asc"}, {field2: "desc"}]
   // Dit wordt gebruikt in de sort functie van prisma
   protected SortStringToSortObj<oType>(sort: string): oType[]
   {
      const retVal: oType[] = [];
      if (!sort) return undefined;

      sort.split(',').forEach(part =>  // splits op komma
      {
         const [field, order] = part.trim().split(' ');

         if (part.includes('.')) {
            const [table, child_field] = field.split('.');
            const sortObj = {} as oType;
            sortObj[table] = {};
            sortObj[table][child_field] = order ? order.toLowerCase() : "asc" as oType;    // standaard asc
            retVal.push(sortObj);
         }
         else
         {
            const sortObj = {} as oType;
            sortObj[field] = order ? order.toLowerCase() : "asc" as oType;    // standaard asc
            retVal.push(sortObj);
         }
      });
      return retVal;
   }
}