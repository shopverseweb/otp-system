import { AdminSessionsPanel } from '@/components/overview/AdminSessionsPanel';
import { OtpConsoleCard } from '@/components/overview/OtpConsoleCard';
import { SmsOverviewCard } from '@/components/overview/SmsOverviewCard';
import { WhatsAppDeviceCard } from '@/components/overview/WhatsAppDeviceCard';

export default function OverviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
          Overview
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your official OTP messaging transport, test first-party verification codes, and monitor your Masked SMS OTP Gateway.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <WhatsAppDeviceCard />
        <OtpConsoleCard />
      </div>

      <SmsOverviewCard />

      <AdminSessionsPanel />
    </div>
  );
}
