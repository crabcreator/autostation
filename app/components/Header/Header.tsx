'use client'
import Link from 'next/link'
import React from 'react'
import Image from 'next/image'
import Logo from '@/public/img/ticket-bold.svg'
import AccountIcon from '@/public/img/account-icon.svg'
import { usePathname } from 'next/navigation'

const Header = () => {
  const pathname = usePathname();
  
  return (
    <header className='flex bg-white h-15 items-center'>
        <Link href='/' className='flex items-center ml-10'>
            <Image src={Logo} alt='' width={30}></Image>
            <span className='ml-2 text-2xl font-bold'>ticket.ua</span>
        </Link>
        <Link href='/departures' className={`ml-5 mr-5 link ${pathname.includes('/departures') ? 'text-primary' : ''}`}>Розклад</Link>
        <Link href='/info' className={`mr-auto link ${pathname.includes('/info') ? 'text-primary' : ''}`}>Довідковий центр</Link>
        <Link href='/admin' className={`ml-auto mr-5 link ${pathname.includes('/admin') ? 'text-primary' : ''}`}>Адмін-панель</Link>
        <Link href='/profile' className='mr-10'>
            <Image src={AccountIcon} alt='profile' width={30}></Image>
        </Link>
    </header>
  )
}

export default Header