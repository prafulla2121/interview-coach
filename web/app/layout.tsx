import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import Link from 'next/link';
import { ThemeProvider } from '@/components/app/theme-provider';
import { ThemeToggle } from '@/components/app/theme-toggle';
import '@/styles/globals.css';

const archivo = Archivo({
  variable: '--font-archivo',
  subsets: ['latin'],
  axes: ['wdth'],
});

export const metadata: Metadata = {
  title: 'Interview Coach',
  description:
    'A voice interviewer asks you five questions for an engineering role, then gives you a marksheet.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} font-sans antialiased`}
    >
      <body className="min-h-svh overflow-x-hidden">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <header className="no-print mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-5 sm:px-8">
            <Link href="/" className="wide text-lg font-extrabold tracking-tight">
              Interview Coach
            </Link>
            <ThemeToggle />
          </header>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
