// Overrides distinguish body from marketing segment. Where the exact variant is
// ambiguous (e.g. Série 4), the catalogue keeps "Type à confirmer".
const overrides:Record<string,string>={
 'Fiat|Topolino':'Quadricycle','Dacia|Spring':'Micro-citadine','Leapmotor|T03':'Micro-citadine','NEO Motors|DIAL-E':'Micro-citadine',
 'Kia|Picanto':'Citadine','Renault|Clio':'Citadine','Renault|Renault 5 E-Tech':'Citadine',
 'Honda|HR-V':'Crossover','Kia|Sonet':'SUV','Renault|Austral':'SUV','Renault|Boreal':'SUV','Renault|Captur':'Crossover','Renault|Kardian':'Crossover',
 'Renault|Arkana':'SUV coupé','Renault|Rafale':'SUV coupé','Mercedes-Benz|GLC Coupé':'SUV coupé','Mercedes-Benz|GLE Coupé':'SUV coupé',
 'BMW|X4':'SUV coupé','BMW|X6':'SUV coupé','Volvo|EC40':'SUV coupé',
 'Renault|Express':'Ludospace','Renault|Kangoo':'Ludospace','Citroën|Berlingo':'Ludospace','Fiat|Doblò':'Ludospace',
 'Peugeot|Rifter':'Ludospace','Volkswagen|Caddy':'Ludospace',
 'Renault|Master':'Fourgon','DFSK|EC35':'Fourgon','Opel|Movano':'Fourgon','Peugeot|Boxer':'Fourgon','Peugeot|Partner':'Fourgon','Volkswagen|Crafter':'Fourgon','Volkswagen|Caddy Cargo':'Fourgon',
 'Isuzu|Série F':'Camion','Isuzu|Série N':'Camion',
 'Renault|Megane Sedan':'Berline','Volkswagen|Golf':'Compacte','Volkswagen|T-Cross':'Crossover','Volkswagen|Taigo':'SUV coupé','Volkswagen|Touareg':'SUV',
 'Denza|Z9GT':'Break de chasse','ZEEKR|001':'Break de chasse','Peugeot|408':'Fastback','Citroën|C4 X':'Fastback',
 'BMW|M4':'Coupé','Mercedes-Benz|CLE Coupé':'Coupé','Maserati|GT2 Stradale':'Coupé','Maserati|GranTurismo':'Coupé',
 'Mercedes-Benz|CLE Cabriolet':'Cabriolet','Mercedes-Benz|SL Roadster':'Cabriolet','MG|Cyberster':'Cabriolet','Mini|Cooper Cabrio':'Cabriolet',
 'Chery|Himla':'Pick-up','Ford|Ranger Next-Gen':'Pick-up','Foton|Tunland':'Pick-up','Great Wall|Poer':'Pick-up',
 'Isuzu|D-Max':'Pick-up','KGM|Grand Musso':'Pick-up','Peugeot|Landtrek':'Pick-up','Riddara|RD6':'Pick-up',
 'Mahindra|Pik-Up double cabine':'Pick-up','Mahindra|Pik-Up simple cabine':'Pick-up',
 'Mitsubishi|L200 Double Cabine':'Pick-up','Mitsubishi|L200 Simple Cabine':'Pick-up','Toyota|Hilux Double Cab':'Pick-up','Toyota|Hilux Single Cab':'Pick-up',
 'DFSK|EC31':'Camionnette plateau','DFSK|K01H':'Camionnette plateau','DFSK|K01S':'Camionnette plateau',
 'Hyundai|H100':'Camionnette plateau','Foton|TM':'Camionnette plateau',
};
export const resolvedBody=(brand:string,model:string,segment:string|null)=>overrides[brand+'|'+model]??segment;
