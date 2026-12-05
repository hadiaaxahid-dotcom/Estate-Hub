import '../index.css';
import '../App.css';

export const metadata = {
  title: 'EstateHub | Places with possibility',
  description: 'Find a home or share your property listing with EstateHub.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div id="root">{children}</div>
      </body>
    </html>
  );
}
