import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello() {
    return {
      message: 'Hello World!',
    };
  }

  getHealth() {
    return {
      status: 'ok',
    };
  }
}
