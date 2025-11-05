import BaseSocketService, { SocketResponse } from "../api-base/socket.io-base-service";


export interface KlineData {
  symbol: string;
  interval: string;
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export default class SubscribeKlineService {
  static getSocket() {
    throw new Error('Method not implemented.');
  }
  private static socket = BaseSocketService.getSocket();

  // Emit subscribeKline event with no payload
  public static subscribeKline() {
    // Use a public method to emit the event instead of calling the protected handleEvent
    return this.socket.emit('binance-socket/subscribeKline');
  }

  // Subscribe to klineData event
  public static onKlineData(callback: (data: KlineData) => void) {
    BaseSocketService.subscribe<KlineData>('klineData', callback, 'klineData');
  }

  // Subscribe to symbols event
  public static onSymbols(callback: (symbols: string[]) => void) {
    BaseSocketService.subscribe<string[]>('symbols', callback, 'symbols');
  }

  // Handle subscription response
  public static onSubscriptionResponse(callback: (response: SocketResponse<null>) => void) {
    BaseSocketService.subscribe<SocketResponse<null>>('subscriptionResponse', callback, 'subscriptionResponse');
  }

  // Handle socket errors
  public static onError(callback: (error: { message: string }) => void) {
    BaseSocketService.subscribe<{ message: string }>('error', callback, 'error');
  }
}