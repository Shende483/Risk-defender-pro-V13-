import { Module } from '@nestjs/common';
import { LiveGateway } from './live.gateway';
import { SocketService } from './socket.service';
import { JwtModule } from '@nestjs/jwt';
import { WsAuthGuard } from './ws-auth.guard';
import jwtConfing from 'src/config/jwt.confing';

@Module({
  imports: [
  JwtModule.registerAsync(jwtConfing.asProvider()),  
  ],
  providers: [LiveGateway, SocketService, WsAuthGuard],
  exports: [SocketService],
})
export class WebsocketModule {}
