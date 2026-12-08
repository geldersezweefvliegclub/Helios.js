// één event per ontvangen soort bericht, MqttService bepaalt aan de hand van het topic welk event verstuurd wordt
export const MQTT_HEARTBEAT = 'mqtt.heartbeat';

// verstuurd door MqttService na iedere geslaagde (her)verbinding met de broker
export const MQTT_VERBONDEN = 'mqtt.verbonden';

export class HeartbeatEvent
{
   constructor(
      public readonly naam: string,
      public readonly statusGoed: boolean,
      public readonly details: unknown,
      public readonly ontvangen: Date,          // TIJD uit de heartbeat, of het moment van ontvangst
      public readonly topic: string,            // het topic, om het retained bericht te kunnen wissen
   )
   {
   }
}
