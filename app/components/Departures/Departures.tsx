'use client'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import React, { useState } from 'react'
import DepsTable, { DepartureWithRoute } from '../DepsTable/DepsTable'
import { ChevronDown, RotateCcw } from 'lucide-react'
import { Calendar } from '@/components/ui/calendar'

export type DeparturesProps = {
    departures: DepartureWithRoute[]
}

const Departures = ({departures}:DeparturesProps) => {

    const [searchValue, setSearchValue] = useState<string>("");
    const [date, setDate] = useState<Date | undefined>(new Date())

    const search = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchValue(e.target.value);
    }

  return (
    <div>
        <h1 className='text-3xl font-semibold my-5 text-center'>Розклад</h1>
        <div className='bg-white flex flex-col items-center min-h-screen'>
            <div>
                <div className='flex mt-5 mb-2'>
                    <Input placeholder='Шукати...' className='max-w-sm' onChange={e => search(e)} />
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className='ml-auto'>Дата <ChevronDown /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                            <Calendar
                                mode="single"
                                selected={date}
                                onSelect={setDate}
                                captionLayout="dropdown"
                            />
                            <div className='flex justify-center pb-3'>
                                <Button 
                                    variant='ghost' 
                                    className='text-primary hover:text-primary'
                                    onClick={() => setDate(new Date())}
                                >
                                    Скинути <RotateCcw />
                                </Button>
                            </div>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                
                <DepsTable departures={departures} search={searchValue} date={date} />
            </div>
        </div>
    </div>
  )
}

export default Departures