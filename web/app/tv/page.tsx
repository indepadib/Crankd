import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'VROOQ TV | Le journal auto marocain',
  description: 'Repères d’achat et nouveautés automobiles au Maroc, avec leurs sources.',
};

const SOURCE =
  'https://www.dacia.ma/notre-gamme/sandero-stepway-crossover.html';

export default function VrooqTvPage() {
  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <nav aria-label="Navigation VROOQ TV" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/feed" className="underline underline-offset-4">Fil VROOQ</Link>
          <Link href="/voitures-neuves" className="underline underline-offset-4">Voitures neuves au Maroc</Link>
        </nav>

        <header className="mt-10 border-b border-neutral-800 pb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-300">Édition Maroc</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">VROOQ TV</h1>
          <p className="mt-4 max-w-xl leading-relaxed text-neutral-300">
            Le journal auto pour comparer les nouveautés et savoir quoi vérifier avant de demander un devis.
          </p>
        </header>

        <section aria-label="Derniers sujets" className="mt-8">
          <article aria-labelledby="stepway-title" className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 sm:p-8">
            <p className="text-sm font-semibold text-orange-300">
              Décryptage écrit · <time dateTime="2026-12-05">5 décembre 2026</time>
            </p>
            <h2 id="stepway-title" className="mt-3 text-2xl font-bold sm:text-3xl">
              Sandero Stepway : quoi comparer entre Essential et Extreme ?
            </h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-neutral-300">
              Dacia Maroc annonce les finitions Essential et Extreme. Le tarif de départ affiché pour Essential
              est de 158 000 DH à la date du relevé. Ce repère constructeur n’est ni un devis final ni une
              confirmation de stock.
            </p>
            <h3 className="mt-6 font-semibold">À vérifier avant de choisir</h3>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-neutral-300">
              <li>Comparer le prix total écrit, options et frais compris, pour les deux finitions.</li>
              <li>Faire confirmer la motorisation et les équipements réellement inclus, plutôt que ceux du visuel.</li>
              <li>Demander la disponibilité de la configuration et le délai de livraison dans sa ville.</li>
            </ol>
            <a href={SOURCE} className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-orange-300 px-4 font-semibold text-neutral-950">
              Consulter la fiche officielle Dacia Maroc
            </a>
            <p className="mt-3 text-sm text-neutral-400">
              Contenu éditorial, sans essai routier ni partenariat commercial.
            </p>
          </article>
        </section>
      </div>
    </main>
  );
}
