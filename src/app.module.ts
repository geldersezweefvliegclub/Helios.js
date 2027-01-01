import {Module} from '@nestjs/common';
import {ConfigModule, ConfigService} from '@nestjs/config';
import {ServeStaticModule} from '@nestjs/serve-static';
import {TypesGroepenModule} from './modules/types-groepen/types-groepen.module';
import {EventEmitterModule} from '@nestjs/event-emitter';
import {ScheduleModule} from '@nestjs/schedule';
import {HeliosController} from './core/controllers/helios/helios.controller';
import {TypesModule} from './modules/types/types.module';
import {AuditModule} from './modules/audit/audit.module';
import {HeliosCoreModule} from './core/helios.core.module';
import {LedenModule} from './modules/leden/leden.module';
import {LoginModule} from './modules/login/login.module';
import {AuthorisatieModule} from './modules/authorisatie/authorisatie.module';
import {BrandstofModule} from './modules/brandstof/brandstof.module';
import {VliegtuigenModule} from './modules/vliegtuigen/vliegtuigen.module';
import {CompetentiesModule} from './modules/competenties/competenties.module';
import {AgendaModule} from './modules/agenda/agenda.module';
import {JournaalModule} from './modules/journaal/journaal.module';
import {VliegtuigBerichtenModule} from './modules/vliegtuig-berichten/vliegtuig-berichten.module';
import {DocumentenModule} from './modules/documenten/documenten.module';
import {WinterwerkModule} from './modules/winterwerk/winterwerk.module';
import {DagInfoModule} from './modules/dag-info/dag-info.module';
import {DagRapportenModule} from './modules/dag-rapporten/dag-rapporten.module';
import {TransactiesModule} from './modules/transacties/transacties.module';
import {AanwezigLedenModule} from './modules/aanwezig-leden/aanwezig-leden.module';
import {AanwezigVliegtuigenModule} from './modules/aanwezig-vliegtuigen/aanwezig-vliegtuigen.module';
import {RoosterModule} from './modules/rooster/rooster.module';
import {DienstenModule} from './modules/diensten/diensten.module';
import {FacturenModule} from './modules/facturen/facturen.module';
import {TracksModule} from './modules/tracks/tracks.module';
import {ReserveringModule} from './modules/reservering/reservering.module';
import {StartlijstModule} from './modules/startlijst/startlijst.module';
import {ProgressieModule} from './modules/progressie/progressie.module';
import {SysteemStatusModule} from './modules/systeem-status/systeem-status.module';
import {MqttModule} from './mqtt/mqtt.module';
import config from './config/configuration';


@Module({
   imports: [
      ConfigModule.forRoot({                 // Moet als eerste staan
         isGlobal: true,
         load: [config]
      }),
      // serveert geuploade documenten/avatars (zie DocumentenService/LedenService) statisch onder
      // /documenten/* resp. /avatars/*, analoog aan de directe bestandslink
      // app_settings.DocDir/AvatarDir komen uit DOC_DIR/AVATAR_DIR in .env, zie configuration.ts
      ServeStaticModule.forRootAsync({
         useFactory: (configService: ConfigService) => [
            {
               rootPath: configService.get<string>('app_settings.DocDir') ?? '/var/www/html/documenten',
               serveRoot: '/documenten',
            },
            {
               rootPath: configService.get<string>('app_settings.AvatarDir') ?? '/var/www/html/avatars',
               serveRoot: '/avatars',
            },
         ],
         inject: [ConfigService],
      }),
      EventEmitterModule.forRoot(),
      ScheduleModule.forRoot(),
      ConfigModule,
      HeliosCoreModule,
      MqttModule,
      TypesGroepenModule,
      TypesModule,
      AuditModule,
      LedenModule,
      LoginModule,
      AuthorisatieModule,
      BrandstofModule,
      VliegtuigenModule,
      CompetentiesModule,
      AgendaModule,
      JournaalModule,
      VliegtuigBerichtenModule,
      DocumentenModule,
      WinterwerkModule,
      DagInfoModule,
      DagRapportenModule,
      TransactiesModule,
      AanwezigLedenModule,
      AanwezigVliegtuigenModule,
      RoosterModule,
      DienstenModule,
      FacturenModule,
      TracksModule,
      ReserveringModule,
      StartlijstModule,
      ProgressieModule,
      SysteemStatusModule,
   ],
   controllers: [HeliosController],
   providers: [],
})
export class AppModule
{
}
