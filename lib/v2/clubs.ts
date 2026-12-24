/**
 * Ficha propia de los clubes de Liga MX, por id del proveedor. API-Football
 * manda los nombres sin acentos ("Leon", "Club Queretaro"), abreviaturas
 * repetidas ("CLU" para tres clubes) y ningún color. El sembrado diario aplica
 * esta ficha por encima; los slugs (URLs públicas) no cambian.
 */
export type Club = { name: string; shortName: string; colorPrimary: string; colorSecondary: string };

const club = (name: string, shortName: string, colorPrimary: string, colorSecondary: string): Club => ({ name, shortName, colorPrimary, colorSecondary });

export const CLUBS: Record<number, Club> = {
  2278: club("Guadalajara", "GDL", "#CE1126", "#0B2A5B"),
  2279: club("Tigres", "TIG", "#F6A800", "#0055A4"),
  2280: club("Tijuana", "TIJ", "#B5121B", "#111111"),
  2281: club("Toluca", "TOL", "#D50032", "#FFFFFF"),
  2282: club("Monterrey", "MTY", "#12357A", "#FFFFFF"),
  2283: club("Atlas", "ATS", "#C4122F", "#111111"),
  2285: club("Santos", "SAN", "#00834A", "#FFFFFF"),
  2286: club("Pumas", "PUM", "#C49A4A", "#0C2340"),
  2287: club("América", "AME", "#FFD400", "#0B2A5B"),
  2288: club("Necaxa", "NEC", "#D71920", "#FFFFFF"),
  2289: club("León", "LEO", "#00954C", "#FFFFFF"),
  2290: club("Querétaro", "QRO", "#1766B5", "#111111"),
  2291: club("Puebla", "PUE", "#1E6FC0", "#FFFFFF"),
  2292: club("Pachuca", "PAC", "#0A3FA0", "#FFFFFF"),
  2295: club("Cruz Azul", "CAZ", "#0050B5", "#D71920"),
  2298: club("Juárez", "JUA", "#4FAE33", "#111111"),
  2312: club("Atlante", "ATE", "#7A1531", "#12357A"),
  2314: club("Atlético San Luis", "ASL", "#D2202F", "#12357A"),
};
