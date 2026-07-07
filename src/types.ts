export interface Employee {
  id: string
  name: string
  title: string | null
  active: boolean
  created_at: string
}

export interface Criterion {
  id: number
  name: string
  short_name: string
  sort_order: number
  active: boolean
}

export interface Rating {
  id: string
  employee_id: string
  criterion_id: number
  rating_date: string // yyyy-mm-dd
  score: number // 1..5
}

export interface RatingInput {
  employee_id: string
  criterion_id: number
  rating_date: string
  score: number
}
