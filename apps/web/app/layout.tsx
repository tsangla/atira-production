import { AuthProvider } from '@/lib/auth/context';
import Navigation from '@/components/Navigation';
import './globals.css';

export const metadata = {
  title: 'Atira - Community Platform',
  description: 'Connect, engage, and grow with Atira',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>
        <AuthProvider>
          <Navigation />
          <main style={{ minHeight: 'calc(100vh - 70px)' }}>
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
