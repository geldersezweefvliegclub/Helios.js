import {Module} from '@nestjs/common';
import {SysteemStatusController} from './systeem-status.controller';
import {SysteemStatusService} from './systeem-status.service';
import {AuthorisatieModule} from "../authorisatie/authorisatie.module";
import {MqttModule} from "../../mqtt/mqtt.module";

// de heartbeats komen als event (MQTT_HEARTBEAT) van MqttService, zie src/mqtt. MqttService ook voor het wissen van
// de bewaarde (retained) heartbeats bij ResetSystemStatus
@Module({
  imports: [AuthorisatieModule, MqttModule],
  controllers: [SysteemStatusController],
  providers: [SysteemStatusService]
})
export class SysteemStatusModule {}
