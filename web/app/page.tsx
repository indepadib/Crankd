import type { Metadata } from 'next';
import Home from './market-home';
import { MemberLanding } from '@/components/MemberLanding';

const title = 'Pièces auto et voitures neuves ou d’occasion au Maroc | VROOQ';
const description = 'Cherche des pièces par modèle ou référence, découvre les annonces d’occasion et compare les voitures neuves au Maroc. Catalogues accessibles sans compte.';
const canonical = 'https://vrooq.com/';

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: 'website', locale: 'fr_MA', siteName: 'VROOQ' },
};

export default function HomePage() {
    return <MemberLanding><Home /></MemberLanding>;
}
