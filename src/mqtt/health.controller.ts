import {Controller, Get, HttpStatus, Res} from '@nestjs/common';
import {ApiOperation, ApiResponse, ApiTags} from '@nestjs/swagger';
import type {Response} from 'express';
import {HeartbeatService} from './heartbeat.service';
import {HeartbeatBericht} from './mqtt.types';

// GET /Health, zonder inloggen, voor de Docker healthcheck of een andere monitor. Geeft dezelfde status als de
// heartbeat: het laatst gemaakte heartbeat bericht (zie HeartbeatService.health()), met HTTP 200 als STATUS_GOED en
// anders 503. Zo hoeft een healthcheck alleen naar de HTTP status te kijken
@Controller('Health')
@ApiTags('Health')
export class HealthController
{
   constructor(private readonly heartbeatService: HeartbeatService)
   {
   }

   @Get()
   @ApiOperation({summary: 'Status van Helios.js, gelijk aan de laatste heartbeat (gezc/heartbeat). Zonder inloggen.'})
   @ApiResponse({status: HttpStatus.OK, description: 'STATUS_GOED: sinds de vorige heartbeat geen fout gelogd.'})
   @ApiResponse({status: HttpStatus.SERVICE_UNAVAILABLE, description: 'STATUS_GOED onwaar: een fout sinds de vorige heartbeat, opstarten of afsluiten.'})
   health(@Res({passthrough: true}) res: Response): HeartbeatBericht
   {
      const bericht = this.heartbeatService.health();
      res.status(healthStatus(bericht));
      return bericht;
   }
}

// HTTP 200 als STATUS_GOED, anders 503
export function healthStatus(bericht: HeartbeatBericht): number
{
   return bericht.STATUS_GOED ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
}
