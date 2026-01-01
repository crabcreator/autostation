import { Button } from '@/components/ui/button';
import Link from 'next/link';
import React from 'react'

interface SearchParamsProps {
  searchParams: Promise<{
    msg: 'seatOccupied' | '';
  }>
}

const ErrorPage = async ({searchParams}: SearchParamsProps) => {
  return (
    <div className='w-screen h-screen flex flex-col items-center justify-center'>
        <span className='text-lg font-medium'>{(await searchParams).msg == 'seatOccupied' ? 'Це місце вже зайняте :(' : 'Щось пішло не так :('}</span>
        <Link href='/'>
            <Button variant='link'>На головну</Button>
        </Link>
    </div>
  )
}

export default ErrorPage