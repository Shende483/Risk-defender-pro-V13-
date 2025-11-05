import { Injectable } from '@nestjs/common';
import { LiveGateway } from './live.gateway';
import { Server } from 'socket.io';

@Injectable()
export class SocketService {
  constructor(private readonly gateway: LiveGateway) {}

  on(event: string, callback: (data: any) => void) {
    this.gateway.server.on('connection', (socket) => {
      socket.on(event, callback);
    });
  }

  toUser(userId: string, event: string, data: any) {
    this.gateway.server.to(userId).emit(event, data);
  }

  broadcast(event: string, data: any) {
    this.gateway.server.emit(event, data);
  }
}