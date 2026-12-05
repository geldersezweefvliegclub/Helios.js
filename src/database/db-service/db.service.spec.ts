import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { DbService } from './db.service';

describe('DbService', () => {
  let service: DbService;

  beforeEach(async () => {
    // DbService leest LOGGING.SQL uit de ConfigService; compile() roept onModuleInit niet aan, dus er wordt geen
    // verbinding met de database gemaakt
    const module: TestingModule = await Test.createTestingModule({
      providers: [DbService, {provide: ConfigService, useValue: {getOrThrow: () => false}}],
    }).compile();

    service = module.get<DbService>(DbService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
