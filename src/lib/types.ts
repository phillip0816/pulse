// Row shapes, matching supabase/migrations. Kept by hand so they stay readable.

export type Profile = {
  id: string
  name: string
  photo_url: string | null
  city: string | null
  activity: string
  pace_sec_km: number | null
}
