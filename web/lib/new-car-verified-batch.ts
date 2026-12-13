type VerifiedCarInput = {
    slug: string;
    brand: 'Dacia' | 'Renault';
    dbName: string;
    label: string;
    category: 'Citadine' | 'Berline' | 'SUV';
    priceSource: `https://${string}`;
    techSource?: `https://${string}`;
    priceMad: number;
    sourceVersion: string;
    dbVersion: string | null;
    fuel: 'Essence' | 'Diesel';
    powerHp: number;
    gearbox: string;
    photo: {
        file: `/voitures/${string}.jpg`;
        width: number;
        height: number;
        source: `https://commons.wikimedia.org/wiki/File:${string}`;
        author: string;
        license: 'CC BY 4.0' | 'CC BY-SA 4.0' | 'CC BY-SA 3.0 DE';
        licenseUrl: `https://creativecommons.org/licenses/${string}`;
        generation: string;
        alt: string;
    };
};

const verificationDate = '2026-12-13';
const facts = [
    {
        slug: 'dacia-sandero',
        brand: 'Dacia',
        dbName: 'Sandero',
        label: 'Dacia Sandero Streetway',
        category: 'Citadine',
        priceSource: 'https://www.dacia.ma/notre-gamme/sandero-citadine/configurateur.html',
        priceMad: 133000,
        sourceVersion: 'Streetway Essential 1.0 TCe 100 ch',
        dbVersion: 'Streetway Essential TCe 100',
        fuel: 'Essence',
        powerHp: 100,
        gearbox: 'Manuelle 5 rapports',
        photo: {
            file: '/voitures/dacia-sandero.jpg', width: 960, height: 690,
            source: 'https://commons.wikimedia.org/wiki/File:2026_Dacia_Sandero_III_IMG_5889.jpg',
            author: 'Alexander Migl', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
            generation: 'Dacia Sandero III restylée',
            alt: 'Dacia Sandero III restylée, photo illustrative',
        },
    },
    {
        slug: 'dacia-sandero-stepway',
        brand: 'Dacia',
        dbName: 'Sandero Stepway',
        label: 'Dacia Sandero Stepway',
        category: 'Citadine',
        priceSource: 'https://www.dacia.ma/notre-gamme/sandero-stepway-crossover/configurateur.html',
        priceMad: 158000,
        sourceVersion: 'Stepway Essential 1.0 TCe 100 ch CVT',
        dbVersion: null,
        fuel: 'Essence',
        powerHp: 100,
        gearbox: 'Automatique CVT',
        photo: {
            file: '/voitures/dacia-sandero-stepway.jpg', width: 960, height: 539,
            source: 'https://commons.wikimedia.org/wiki/File:Dacia_Sandero_Stepway_(III,_Facelift)_%E2%80%93_f_11102025.jpg',
            author: 'M 93', license: 'CC BY-SA 3.0 DE', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/de/',
            generation: 'Dacia Sandero Stepway III restylée',
            alt: 'Dacia Sandero Stepway III restylée, photo illustrative',
        },
    },
    {
        slug: 'dacia-logan',
        brand: 'Dacia',
        dbName: 'Logan',
        label: 'Dacia Logan',
        category: 'Berline',
        priceSource: 'https://www.dacia.ma/notre-gamme/logan-berline/configurateur.html',
        priceMad: 140500,
        sourceVersion: 'Essential TCe 100',
        dbVersion: 'Essential TCe 100',
        fuel: 'Essence',
        powerHp: 100,
        gearbox: 'Manuelle 5 rapports',
        photo: {
            file: '/voitures/dacia-logan.jpg', width: 960, height: 720,
            source: 'https://commons.wikimedia.org/wiki/File:Dacia_Logan_Mk3_(facelift)_-_Front_View_(1).jpg',
            author: '(G)jabz', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
            generation: 'Dacia Logan III restylée',
            alt: 'Dacia Logan III restylée, photo illustrative',
        },
    },
    {
        slug: 'dacia-duster',
        brand: 'Dacia',
        dbName: 'Duster',
        label: 'Dacia Duster',
        category: 'SUV',
        priceSource: 'https://www.dacia.ma/notre-gamme/suv-duster/configurateur.html',
        techSource: 'https://www.dacia.ma/notre-gamme/suv-duster.html',
        priceMad: 232000,
        sourceVersion: 'Essential diesel',
        dbVersion: 'Essential Diesel',
        fuel: 'Diesel',
        powerHp: 115,
        gearbox: 'Manuelle 6 rapports',
        photo: {
            file: '/voitures/dacia-duster.jpg', width: 960, height: 642,
            source: 'https://commons.wikimedia.org/wiki/File:2024_Dacia_Duster_front.jpg',
            author: 'Corvettec6r', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
            generation: 'Dacia Duster III',
            alt: 'Dacia Duster de troisième génération, photo illustrative',
        },
    },
    {
        slug: 'renault-kardian',
        brand: 'Renault',
        dbName: 'Kardian',
        label: 'Renault Kardian',
        category: 'SUV',
        priceSource: 'https://www.renault.ma/vehicules-particuliers/kardian/configurateur.html',
        priceMad: 178000,
        sourceVersion: 'Équilibre 1.0 TCe 100 X-Tronic',
        dbVersion: null,
        fuel: 'Essence',
        powerHp: 100,
        gearbox: 'Automatique CVT',
        photo: {
            file: '/voitures/renault-kardian.jpg', width: 960, height: 540,
            source: 'https://commons.wikimedia.org/wiki/File:Renault_Kardian_Evolution_MT_2026_-_FRONTAL.jpg',
            author: 'SoyAaront', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
            generation: 'Renault Kardian I',
            alt: 'Renault Kardian de première génération, photo illustrative',
        },
    },
] as const satisfies readonly VerifiedCarInput[];

// The configurator total is for the default vehicle build, not an on-the-road quotation.
export const verifiedCarBatch = facts.map((car) => ({
    ...car,
    market: 'MA' as const,
    verifiedAt: verificationDate,
    currency: 'MAD' as const,
    priceKind: 'default-configurator-vehicle-total' as const,
    fees: 'unknown' as const,
    stock: 'unknown' as const,
    priceContext: 'Tarif de configuration sans options payantes. Frais et disponibilité à confirmer.',
    photo: {
        ...car.photo,
        useNote: 'Photo du modèle, coloris et finition non contractuels.',
        changes: 'Redimensionnement et recompression JPEG.',
    },
}));
