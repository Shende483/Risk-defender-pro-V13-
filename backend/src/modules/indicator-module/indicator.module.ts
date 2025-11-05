import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios'; // Import HttpModule
import { IndicatorService } from './indicator.service';
import { WebsocketModule } from 'src/common/socket.io(websocket)/websocket.module';


@Module({
  imports: [WebsocketModule, HttpModule], // Add HttpModule to imports
  controllers: [],
  providers: [
   // IndicatorService
  ],
  exports: [
  //  IndicatorService
  ],
})
export class IndicatorModule {}