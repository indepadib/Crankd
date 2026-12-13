import type {BodyStyle} from '@/lib/new-car-browse';

const silhouettes:Record<BodyStyle['glyph'],string>={
  quad:'M4 15v-5l4-1 1-4h6l2 4 3 1v7H4Z',
  micro:'M3 14v-3l4-1 2-5h5l3 6 3 1v5H3Z',
  suvCoupe:'M2 14v-3l3-1 3-5h7l5 5 2 3v4H2Z',
  ludo:'M2 14v-4l4-5h13l2 4v8H2Z',
  fastback:'M2 14l2-3 4-1 2-4h6l4 5 2 1v5H2Z',
  wagon:'M2 14l2-3 3-1 3-4h10l2 5v6H2Z',
  coupe:'M2 14l2-2 3-1 3-5h5l4 5 3 2v4H2Z',
  cabrio:'M2 14v-3l5-1 3-3h2l-2 4h10l2 3v3H2Z',
  pickup:'M2 14v-4l4-1 2-4h6l2 6h6v6H2Z',
  flatbed:'M2 14V6h7l3 5h10v6H2Z',
  truck:'M2 17V6h6v-2h13v13H2Z',
  city:'M2 14v-3l3-1 2-5h8l3 5 3 1 1 3v3H2Z',
  compact:'M2 15l1-4 3-1 3-5h7l4 5 2 1v6H2Z',
  suv:'M2 14v-3l3-1 3-5h10l3 5 1 1v6H2Z',
  crossover:'M2 14l2-3 3-1 3-5h7l3 5 2 2v5H2Z',
  sedan:'M2 14l1-3 4-1 3-4h6l4 4 2 1v6H2Z',
  mpv:'M2 14v-4l4-5h11l4 6 1 2v4H2Z',
  van:'M2 14V5h13l4 3 3 5v4H2Z',
  unknown:'M2 14l2-3 3-1 3-4h7l3 4 2 2v5H2Z',
};
export function VehicleBodyIcon({glyph}:{glyph:BodyStyle['glyph']}) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 shrink-0" aria-hidden="true">
    <path d={silhouettes[glyph]}/>
    {glyph==='unknown'?<path d="M10 10a2 2 0 1 1 3 2v1m0 2h.01"/>:glyph==='van'?<path d="M14 6v5h6"/>:<path d="M7 10h12m-6-4v4"/>}
    <circle cx="6" cy="17" r="2" fill="currentColor" stroke="none"/>
    <circle cx="18" cy="17" r="2" fill="currentColor" stroke="none"/>
  </svg>;
}
