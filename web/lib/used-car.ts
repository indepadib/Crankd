export const usedCarCatalogPath = '/marketplace';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export type UsedCar = {
  id: string;
  make: string;
  model: string;
  year: number | null;
  price: number | null;
  currency: string | null;
  mileage: number | null;
  mileageUnit: 'km' | 'mi' | null;
  location: string | null;
  images: string[];
};

export function usedCarPath(id: string) {
  return uuid.test(id) ? '/voitures-occasion/' + id : null;
}

function validText(value: unknown, max: number) {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  return s.length > 0 && s.length <= max && !/[\r\n@/:]/.test(s) ? s : null;
}

function safeNumber(value: unknown) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value))) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export function usedCarPhoto(value: unknown, origin: string) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    const path = url.pathname.split('/');
    if (url.protocol !== 'https:' || url.origin !== origin || url.username || url.password || url.search || url.hash
      || path.length !== 8 || path.slice(1, 6).join('/') !== 'storage/v1/object/public/vrooq-post-media'
      || !uuid.test(path[6]) || !/^vehicle-listing-[0-9a-f-]{36}\.(?:jpg|png|webp)$/i.test(path[7])) return null;
    return url.href;
  } catch { return null; }
}

export function publicUsedCar(raw: Record<string, unknown>, origin: string): UsedCar | null {
  const id = typeof raw.id === 'string' ? raw.id : '';
  const make = validText(raw.make, 45), model = validText(raw.model, 70);
  if (!usedCarPath(id) || !make || !model) return null;
  const year = safeNumber(raw.year);
  const price = safeNumber(raw.price);
  const rawLocation = validText(raw.location, 45);
  const location = rawLocation && /^[\p{L}\p{M}\s.'’-]+$/u.test(rawLocation) ? rawLocation : null;
  return {
    id, make, model, location,
    year: year && Number.isInteger(year) && year >= 1900 && year <= new Date().getFullYear()+2 ? year : null,
    price: price && price > 0 ? price : null,
    currency: typeof raw.currency === 'string' && /^[A-Z]{3}$/.test(raw.currency) ? raw.currency : null,
    mileage: safeNumber(raw.mileage),
    mileageUnit: raw.mileage_unit === 'km' || raw.mileage_unit === 'mi' ? raw.mileage_unit : null,
    images: Array.isArray(raw.images) ? raw.images.slice(0, 8).flatMap(value => {
      const photo = usedCarPhoto(value, origin);
      return photo ? [photo] : [];
    }) : [],
  };
}

export function usedCarPrice(car: UsedCar) {
  return car.price !== null && car.currency ? numberFormat.format(car.price) + ' ' + (car.currency === 'MAD' ? 'DH' : car.currency) : 'Prix non renseigné';
}

export function usedCarMileage(car: UsedCar) {
  return car.mileage !== null && car.mileageUnit ? numberFormat.format(car.mileage) + ' ' + car.mileageUnit : 'Kilométrage non renseigné';
}
