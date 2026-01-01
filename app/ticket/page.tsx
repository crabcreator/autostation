'use client' // Змінюємо на Client Component для обробки натискання кнопки

import React, { useState } from 'react'
import Header from '../components/Header/Header'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { confirmPaymentAction } from '@/app/actions';
import { useRouter, useSearchParams } from 'next/navigation';// Ваш таймер
import { PaymentTimer } from '../components/PaymentTimer/PaymentTimer';

// Оскільки це Client Component, ми отримуємо параметри через searchParams
const Ticket = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const ticketId = searchParams.get('ticketId');
  const expiresAt = searchParams.get('expiresAt');
  const price = searchParams.get('price');
  const seat = searchParams.get('seat');
  const type = searchParams.get('type');

  if (!ticketId || !expiresAt) return <div>Помилка даних квитка</div>;

  const handlePayment = async () => {
    setIsLoading(true);
    // Імітація затримки банку
    await new Promise(r => setTimeout(r, 1000)); 

    const res = await confirmPaymentAction(Number(ticketId));

    if (res.success) {
        alert("Оплата успішна! Квиток ваш.");
        router.push('/'); // Або на сторінку "Мої квитки"
    } else {
        alert(res.message);
        router.push('/'); 
    }
    setIsLoading(false);
  }

  return (
    <>
      <Header />
      <div className='flex flex-col items-center my-5'>
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className='text-lg text-center'>Оплата квитка</CardTitle>
            <CardDescription className='text-center'>Місце №{seat}</CardDescription>
          </CardHeader>
          <CardContent>
            
            {/* Таймер */}
            <PaymentTimer expiresAt={expiresAt} />

            <table className="w-full text-sm">
              <tbody>
                <tr>
                  <td className='pr-5 pb-2 text-gray-500'>Тип пасажира</td>
                  <td className='pb-2 text-right font-medium'>{type === 'adult' ? 'Дорослий' : 'Дитячий'}</td>
                </tr>
                <tr className="text-lg">
                  <td className='pr-5 pb-2 font-bold'>До сплати</td>
                  <td className='pb-2 text-right font-bold text-primary'>{price} грн</td>
                </tr>
              </tbody>
            </table>
          </CardContent>
          <CardFooter className='justify-center'>
            <Button 
                className="w-full h-12 text-lg" 
                onClick={handlePayment} 
                disabled={isLoading}
            >
                {isLoading ? <Loader2 className="mr-2 animate-spin"/> : null}
                Оплатити
            </Button>
          </CardFooter>
        </Card>
      </div>
    </>
  )
}

export default Ticket