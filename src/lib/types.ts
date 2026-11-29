// Row shapes, matching supabase/migrations. Kept by hand so they stay readable.

export type Profile = {
  id: string
  name: string
  photo_url: string | null
  city: string | null
  activity: string
  pace_sec_km: number | null
}

export type Group = {
  id: string
  name: string
  activity: string
  city: string
  area: string
  timezone: string
  lat: number | null
  lng: number | null
  description: string
  admin_id: string
  price_cents: number
  currency: string
  min_attended: number
  fixed_info: string
}

export type Session = {
  id: string
  group_id: string
  starts_at: string
  meeting_point: string
  distance_km: number | null
  pace_sec_km: number | null
  capacity: number | null
  what_to_bring: string
  price_cents: number
}

/** A session plus how many people tapped "Voy". */
export type SessionWithCount = Session & { going: number }
