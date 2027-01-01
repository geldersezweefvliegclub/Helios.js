import { Module } from '@nestjs/common';
import { VliegtuigBerichtenController } from './vliegtuig-berichten.controller';
import { VliegtuigBerichtenService } from './vliegtuig-berichten.service';
import {AuthorisatieModule} from "../authorisatie/authorisatie.module";
import {HeliosCoreModule} from "../../core/helios.core.module";
import {LedenModule} from "../leden/leden.module";
import {VliegtuigenModule} from "../vliegtuigen/vliegtuigen.module";
import {JournaalModule} from "../journaal/journaal.module";

@Module({
  imports: [AuthorisatieModule, HeliosCoreModule, LedenModule, VliegtuigenModule, JournaalModule],
  controllers: [VliegtuigBerichtenController],
  providers: [VliegtuigBerichtenService]
})
export class VliegtuigBerichtenModule {}
