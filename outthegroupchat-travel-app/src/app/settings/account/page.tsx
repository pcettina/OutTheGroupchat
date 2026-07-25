import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import type { Metadata } from 'next';
import { authOptions } from '@/lib/auth';
import DeleteAccountButton from '@/components/settings/DeleteAccountButton';

export const metadata: Metadata = {
  title: 'Account — OutTheGroupchat',
  description: 'Manage your account, including permanently deleting it.',
};

export default async function AccountSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-lg mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Account</h1>
          <p className="mt-1 text-gray-500">Manage your account and data.</p>
        </div>

        <div className="mb-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <a
            href="/settings/profile"
            className="flex items-center justify-between gap-3 text-sm font-medium text-teal-700 hover:text-teal-800"
          >
            <span>Profile settings</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
          <p className="mt-1 text-xs text-gray-500">
            Update your photo, display name, bio, and home city.
          </p>
        </div>

        {/* Danger zone */}
        <section
          aria-labelledby="danger-zone-heading"
          className="bg-white rounded-2xl shadow-sm border border-red-100 p-6"
        >
          <h2 id="danger-zone-heading" className="text-sm font-semibold text-red-700">
            Danger zone
          </h2>
          <p className="mt-1 mb-4 text-xs text-gray-500">
            Deleting your account is permanent. We erase all of your data,
            including your entire location and presence history — nothing is
            retained after deletion.
          </p>
          <DeleteAccountButton />
        </section>
      </div>
    </main>
  );
}
