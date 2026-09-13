import { useEffect, useState } from 'react'
import { AnimalCard } from '../components/AnimalCard'
import { AnimalFilters, type Filters } from '../components/AnimalFilters'
import { EmptyState } from '../components/EmptyState'
import { Loading } from '../components/Loading'
import { getAnimals } from '../services/public'
import type { Animal } from '../types'
const initial: Filters = { search: '', species: '', size: '', gender: '', city: '', state: '' }
export function AnimalsPage() { const [filters, setFilters] = useState(initial); const [animals, setAnimals] = useState<Animal[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); useEffect(() => { setLoading(true); const timer = setTimeout(() => getAnimals(filters).then(setAnimals).catch(() => setError('Não foi possível carregar os animais. Tente novamente.')).finally(() => setLoading(false)), 250); return () => clearTimeout(timer) }, [filters]); return <section className="section listing"><p className="eyebrow">ENCONTRE SEU COMPANHEIRO</p><h1>Animais para adoção</h1><p className="intro">Todos merecem uma segunda chance. Encontre um amigo que combine com você.</p><AnimalFilters value={filters} onChange={setFilters} onClear={() => setFilters(initial)}/>{loading ? <Loading label="Carregando animais..."/> : error ? <div className="notice error">{error}</div> : animals.length ? <div className="animal-grid">{animals.map(animal => <AnimalCard animal={animal} key={animal.id}/>)}</div> : <EmptyState>Não encontramos animais com esses filtros.<br/><button className="text-button" onClick={() => setFilters(initial)}>Limpar filtros</button></EmptyState>}</section> }
