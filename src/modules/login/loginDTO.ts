import {applyDecorators} from "@nestjs/common";
import {ApiProperty, ApiQuery} from "@nestjs/swagger";
import {RefLid} from "@prisma/client";
import {RefLidDto} from "../../generated/nestjs-dto/refLid.dto";

export const GetLoginRequest  = () =>
   applyDecorators(
      ApiQuery({name: 'INLOGNAAM', required: false, type: String}),
      ApiQuery({name: 'WACHTWOORD', required: false, type: String}),
   );

// Resultaat van LoginService.login(): het access token en het refresh token
export interface LoginResponse {
   Authentication: {
      AccessToken: string,
      ExpiresInMs: number
   },
   Refresh: {
      AccessToken: string,
      ExpiresInMs: number
   }
}

// Wat de client terugkrijgt: alleen het access token. Het refresh token staat alleen in de httpOnly cookie,
// zodat javascript in de browser er niet bij kan.
export type LoginTokenResponse = Pick<LoginResponse, 'Authentication'>;

export class UserInfoRollen {
   @ApiProperty({type: Boolean}) isBeheerderDDWV: boolean;
   @ApiProperty({type: Boolean}) isBeheerder: boolean;
   @ApiProperty({type: Boolean}) isRooster: boolean;
   @ApiProperty({type: Boolean}) isInstructeur: boolean;
   @ApiProperty({type: Boolean}) isCIMT: boolean;
   @ApiProperty({type: Boolean}) isStarttoren: boolean;
   @ApiProperty({type: Boolean}) isRapporteur: boolean;
   @ApiProperty({type: Boolean}) isDDWVCrew: boolean;
   @ApiProperty({type: Boolean}) isTechnicus: boolean;
   @ApiProperty({type: Boolean}) isAangemeld: boolean;
   @ApiProperty({type: Boolean}) isClubVlieger: boolean;
   @ApiProperty({type: Boolean}) isDDWV: boolean;
}

export class UserInfo {
   @ApiProperty({type: RefLidDto, description: 'Gegevens van het ingelogde lid'})
   LidData: RefLid;

   @ApiProperty({type: UserInfoRollen, description: 'Rollen en status van het ingelogde lid'})
   Userinfo: UserInfoRollen;
}
export class LoginMethoden {
   @ApiProperty({type: Boolean, description: 'Inloggen met Google (clubleden) is ingeschakeld'}) Google: boolean;
   @ApiProperty({type: Boolean, description: 'Lokaal inloggen met inlognaam en wachtwoord (DDWV, systeem accounts)'}) Lokaal: boolean;
}
