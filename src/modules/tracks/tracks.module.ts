import {Module} from '@nestjs/common';
import {TracksController} from './tracks.controller';
import {TracksService} from './tracks.service';
import {AuthorisatieModule} from "../authorisatie/authorisatie.module";
import {HeliosCoreModule} from "../../core/helios.core.module";
import {LedenModule} from "../leden/leden.module";

@Module({
  imports: [AuthorisatieModule, HeliosCoreModule, LedenModule],
  controllers: [TracksController],
  providers: [TracksService]
})
export class TracksModule {}
