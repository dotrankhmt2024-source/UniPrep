import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DeepSeekClient } from '../tutor/deepseek.client';
import { AiGatewayService } from './ai-gateway.service';

@Module({
	imports: [ConfigModule],
	providers: [AiGatewayService, DeepSeekClient],
	exports: [AiGatewayService],
})
export class AiGatewayModule {}
