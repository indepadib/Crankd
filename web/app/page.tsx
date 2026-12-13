import type { Metadata } from 'next';
import Home from './home-client';

const title = 'Pièces auto d’occasion au Maroc et demandes de devis | VROOQ';
const description = 'Trouve des pièces auto d’occasion par modèle ou référence au Maroc. Si la pièce manque, découvre comment demander un devis sur VROOQ.';
const canonical = 'https://vrooq.com/';

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: 'website', locale: 'fr_MA', siteName: 'VROOQ' },
};

export default function HomePage() {
    return <Home />;
}
