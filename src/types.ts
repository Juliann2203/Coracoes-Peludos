export type AnimalStatus = 'available' | 'in_process' | 'adopted' | 'archived'
export type Animal = { id: string; name: string; species: 'dog' | 'cat'; breed: string | null; size: 'small' | 'medium' | 'large'; age: number; gender: 'male' | 'female'; description: string; history: string | null; city: string; state: string; status: AnimalStatus; photo_url?: string | null; organization_name?: string; organization_logo_url?: string | null; organization_verified?: boolean }
export type Statistics = { organizations: number; available_animals: number; adopted_animals: number; total_donated: number }
