export const metadata = {
  title: 'LeadBTP SaaS',
  description: 'Lead capture and conversion OS for BTP artisans',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
