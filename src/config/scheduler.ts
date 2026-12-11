// Wachttijd voordat de schedulers bij het opstarten hun eerste opruimronde starten. De applicatie moet eerst
// verbinding maken met MQTT, anders gaan de audit/MQTT berichten van het opruimen verloren.
export const SCHEDULER_OPSTART_VERTRAGING_MS = 15000;
