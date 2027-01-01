import { Module } from '@nestjs/common';
import { JournaalController } from './journaal.controller';
import { JournaalService } from './journaal.service';
import {AuthorisatieModule} from "../authorisatie/authorisatie.module";
import {HeliosCoreModule} from "../../core/helios.core.module";
import {LedenModule} from "../leden/leden.module";
import {VliegtuigenModule} from "../vliegtuigen/vliegtuigen.module";

@Module({
  imports: [AuthorisatieModule, HeliosCoreModule, LedenModule, VliegtuigenModule],
  controllers: [JournaalController],
  providers: [JournaalService],
  exports: [JournaalService]
})
export class JournaalModule {}
