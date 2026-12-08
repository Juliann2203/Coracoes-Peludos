export type AnimalStatus = 'available' | 'in_process' | 'adopted' | 'archived'
export type Animal = { id: string; name: string; species: 'dog' | 'cat'; breed: string | null; size: 'small' | 'medium' | 'large'; age: number; gender: 'male' | 'female'; description: string; history: string | null; city: string; state: string; status: AnimalStatus; photo_url?: string | null; organization_name?: string; organization_logo_url?: string | null; organization_verified?: boolean }
export type Statistics = { organizations: number; available_animals: number; adopted_animals: number; total_donated: number }

export type InterestStatus = 'pending' | 'in_conversation' | 'visit_scheduled' | 'approved' | 'rejected' | 'cancelled'
export type MyInterest = { id: string; animal_id: string; status: InterestStatus; housing_type: string; has_other_animals: boolean; experience_with_animals: string; message: string | null; created_at: string; animal: Animal | null; conversation_id: string | null }
export type OrgAnimal = { id: string; name: string; species: 'dog' | 'cat'; breed: string | null; size: 'small' | 'medium' | 'large'; age: number; gender: 'male' | 'female'; description: string; history: string | null; city: string; state: string; status: AnimalStatus; created_at: string; animal_photos: { url: string; is_primary: boolean }[] }
export type OrgInterest = { id: string; animal_id: string; animal_name: string; animal_species: 'dog' | 'cat'; animal_status: AnimalStatus; adopter_name: string; adopter_email: string; status: InterestStatus; housing_type: string; has_other_animals: boolean; experience_with_animals: string; message: string | null; created_at: string; conversation_id: string | null }

export type ConversationSummary = { conversation_id: string; interest_id: string; animal_id: string; animal_name: string; interest_status: InterestStatus; other_name: string; last_message: string | null; last_message_at: string; unread_count: number }
export type ChatMessage = { id: string; conversation_id: string; sender_id: string; content: string; created_at: string; read_at: string | null }
export type VisitStatus = 'proposed' | 'confirmed' | 'cancelled' | 'completed'
export type Visit = { id: string; interest_id: string; proposed_by: string; scheduled_at: string; note: string | null; status: VisitStatus }
export type DonationStatus = 'pending' | 'confirmed' | 'cancelled'
export type DonationOrg = { id: string; name: string; city: string; state: string; is_verified: boolean; donation_limit: number | null }
export type MyDonation = { id: string; organization_id: string; amount: number; status: DonationStatus; created_at: string; confirmed_at: string | null; organization_name: string }
export type OrgDonation = { id: string; donor_name: string; amount: number; status: DonationStatus; created_at: string; confirmed_at: string | null }
export type PixInfo = { org_name: string; pix_type: string | null; pix_key: string; amount: number; status: DonationStatus }
