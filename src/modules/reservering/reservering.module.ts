import {Module} from '@nestjs/common';
import {ReserveringController} from './reservering.controller';
import {ReserveringService} from './reservering.service';
import {AuthorisatieModule} from "../authorisatie/authorisatie.module";
import {HeliosCoreModule} from "../../core/helios.core.module";
import {LedenModule} from "../leden/leden.module";
import {VliegtuigenModule} from "../vliegtuigen/vliegtuigen.module";

@Module({
  imports: [AuthorisatieModule, HeliosCoreModule, LedenModule, VliegtuigenModule],
  controllers: [ReserveringController],
  providers: [ReserveringService]
})
export class ReserveringModule {}
