import {ApiProperty} from "@nestjs/swagger";
import {IsNotEmpty, IsString, MaxLength} from "class-validator";
import {RefLid} from "@prisma/client";
import {RefLidDto} from "../../generated/nestjs-dto/refLid.dto";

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

// Body van Login/Systeem
export class SysteemLoginDTO {
   @ApiProperty({
      description: "Verklaring (JWT, EdDSA) die de koppeling met zijn privésleutel ondertekent: iss en sub = inlognaam, aud = helios, iat, exp (maximaal 60 seconden na iat) en jti. In de header kid = sha256 (hex) van de publieke sleutel. Eenmalig te gebruiken",
      type: "string",
      maxLength: 2000,
      nullable: false
   })
   @IsString()
   @IsNotEmpty()
   @MaxLength(2000)
   Verklaring: string;
}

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
   @ApiProperty({type: Boolean, description: 'Lokaal inloggen met inlognaam en wachtwoord (DDWV, donateurs)'}) Lokaal: boolean;
}
