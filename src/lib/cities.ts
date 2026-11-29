// Cities Pulse knows about. Adding a city = adding a line here.
export type City = {
  key: string
  name: string
  country: string
  timezone: string
  currency: 'EUR' | 'MXN'
  lat: number
  lng: number
}

export const CITIES: City[] = [
  { key: 'madrid', name: 'Madrid', country: 'España', timezone: 'Europe/Madrid', currency: 'EUR', lat: 40.4168, lng: -3.7038 },
  { key: 'barcelona', name: 'Barcelona', country: 'España', timezone: 'Europe/Madrid', currency: 'EUR', lat: 41.3874, lng: 2.1686 },
  { key: 'cdmx', name: 'Ciudad de México', country: 'México', timezone: 'America/Mexico_City', currency: 'MXN', lat: 19.4326, lng: -99.1332 },
  { key: 'guadalajara', name: 'Guadalajara', country: 'México', timezone: 'America/Mexico_City', currency: 'MXN', lat: 20.6597, lng: -103.3496 },
]

export function cityByKey(key: string | null | undefined): City | undefined {
  return CITIES.find((c) => c.key === key)
}
