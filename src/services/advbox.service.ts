import {
  RestAPIService,
  type RestAPIServiceOptions,
} from '@davidmrtns/mcp-server-lib';

export interface AdvboxServiceOptions extends Omit<
  RestAPIServiceOptions,
  'serviceName' | 'baseUrl'
> {
  baseUrl?: string;
}

export class AdvboxService extends RestAPIService {
  constructor(options: AdvboxServiceOptions = {}) {
    super({
      ...options,
      serviceName: 'ADVBOX',
      baseUrl: options.baseUrl ?? 'https://app.advbox.com.br/api/v1',
      tokenHeader: 'X-ACCESS-TOKEN',
    });
  }
}
