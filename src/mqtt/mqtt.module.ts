import {Module} from '@nestjs/common';
import {MqttService} from './mqtt.service';
import {MqttEventsListener} from './mqtt-events.listener';
import {HeartbeatService} from './heartbeat.service';

// Alles van MQTT: de verbinding met de broker (MqttService), het publiceren van database wijzigingen op gezc/helios
// (MqttEventsListener), de heartbeat (HeartbeatService) en het omzetten van ontvangen berichten naar events (zie mqtt.events.ts)
@Module({
   providers: [
      MqttService,
      MqttEventsListener,     // publiceert alle database wijzigingen op gezc/helios
      HeartbeatService,       // verstuurt de heartbeat van Helios.js op gezc/heartbeat
   ],
   exports: [MqttService],
})
export class MqttModule {}
