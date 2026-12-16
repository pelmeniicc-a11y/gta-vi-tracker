import './globals.css';
import './gta-vi/tracker.css';

export const metadata = {
  title: 'GTA VI Completionist Tracker',
  description: 'Plan your playthrough, explore Leonida and track individual objectives.',
  icons: {icon: '/favicon.svg'}
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
