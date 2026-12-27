import {Module} from '@nestjs/common';
import {LoginController} from './login.controller';
import {LoginService} from './login.service';
import {LedenModule} from "../leden/leden.module";
import {PassportModule} from "@nestjs/passport";
import {JwtModule} from "@nestjs/jwt";
import {JwtStrategy} from "./strategies/jwt.strategy";
import {HeliosCoreModule} from "../../core/helios.core.module";
import {JwtRefreshStrategy} from "./strategies/jwt-refresh.strategy";
import {AuthorisatieModule} from "../authorisatie/authorisatie.module";
import {AanwezigLedenModule} from "../aanwezig-leden/aanwezig-leden.module";
import {GoogleStrategy} from "./strategies/google.strategy";

@Module({
    imports: [HeliosCoreModule, LedenModule, PassportModule, JwtModule, AuthorisatieModule, AanwezigLedenModule],
    controllers: [LoginController],
    providers: [LoginService, JwtStrategy, JwtRefreshStrategy, GoogleStrategy]
})
export class LoginModule {
}
