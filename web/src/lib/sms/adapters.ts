import { SmsProviderAdapter, SmsProviderType } from './provider';
import { androidSimSmsAdapter } from './providers/androidSim';
import { localMaskingSmsAdapter } from './providers/localMasking';
import { mockSmsAdapter } from './providers/mock';
import { twilioSmsAdapter } from './providers/twilio';

const ADAPTERS: Record<SmsProviderType, SmsProviderAdapter> = {
  mock: mockSmsAdapter,
  local_masking: localMaskingSmsAdapter,
  twilio: twilioSmsAdapter,
  android_sim: androidSimSmsAdapter,
};

export function getSmsAdapter(type: string): SmsProviderAdapter {
  if (type === 'local_masking' || type === 'twilio' || type === 'mock' || type === 'android_sim') {
    return ADAPTERS[type];
  }
  return mockSmsAdapter;
}
