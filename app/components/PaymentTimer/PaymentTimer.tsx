'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Clock } from 'lucide-react'

export const PaymentTimer = ({ expiresAt }: { expiresAt: string }) => {
    const router = useRouter();
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date().getTime();
            const end = new Date(expiresAt).getTime();
            const distance = end - now;

            if (distance < 0) {
                clearInterval(interval);
                alert("Час бронювання вичерпано!");
                router.back(); // Повертаємо назад
            } else {
                const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((distance % (1000 * 60)) / 1000);
                setTimeLeft(`${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [expiresAt, router]);

    return (
        <div className="bg-orange-50 text-orange-700 border border-orange-200 px-4 py-2 rounded-md flex items-center justify-center gap-2 font-mono font-bold mb-4">
            <Clock className="w-4 h-4"/> Час на оплату: {timeLeft}
        </div>
    )
}