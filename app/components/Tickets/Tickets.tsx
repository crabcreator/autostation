'use client'

import { allSeats, reserveSeatAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils';
import { Armchair, Baby, User, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { childMultiplier, adultMultiplier } from '@/lib/constants.json'
import React, { useState } from 'react'


interface TicketProps {
  depId: number;
  routeId: number;
  date: string; // ISO рядок для URL
  displayDate: string; // Красива дата для відображення
  arrivalTime: string | null;
  departureTime: string | null;
  selectedStops: number[];
  vehicleId: number;
  seats: allSeats;
  rawPrice: number;
}

const Tickets = ({
    depId, routeId, date, displayDate, arrivalTime, departureTime, 
    selectedStops, vehicleId, seats, rawPrice
}: TicketProps) => {
    
    const router = useRouter();
    const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
    const [ticketType, setTicketType] = useState<'adult' | 'child'>('adult');
    const [isLoading, setIsLoading] = useState(false);

    const finalPrice = ticketType === 'child' ? rawPrice * childMultiplier : rawPrice * adultMultiplier;

    const seatNumbers = Array.from({ length: seats.totalSeats }, (_, i) => i + 1);

    const handleBook = async () => {
        if (!selectedSeat) return;
        setIsLoading(true);

        const res = await reserveSeatAction({
            depId,
            seat: selectedSeat,
            vehicleId,
            station1: selectedStops[0],
            station2: selectedStops[1],
            routeId,
            price: finalPrice
        });

        if (res.success && res.ticketId) {
            const query = new URLSearchParams({
                ticketId: res.ticketId.toString(),
                expiresAt: res.expiresAt!,
                depId: depId.toString(),
                price: finalPrice.toString(),
                seat: selectedSeat.toString(),
                station1: selectedStops[0].toString(),
                station2: selectedStops[1].toString(),
                type: ticketType
            }).toString();

            router.push(`/ticket?${query}`);
        } else {
            alert(res.message || "Не вдалося забронювати місце");
        }
        
        setIsLoading(false);
    };

    return (
        <div className="flex flex-col md:flex-row gap-6 mt-4 w-full max-w-4xl">
            <Card className="flex-1 border shadow-sm">
                <CardHeader>
                    <CardTitle className='text-center text-lg font-medium'>Оберіть місце</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center">
                        <div className="text-xs text-gray-400 mb-2 uppercase tracking-wide">Водій</div>
                        
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 inline-block">
                            <div className="grid grid-cols-5 gap-3">
                                {seatNumbers.map((seat) => {
                                    const isOccupied = seats.occupiedSeats.includes(seat);
                                    const isSelected = selectedSeat === seat;
                                    
                                    return (
                                        <React.Fragment key={seat}>
                                            {/* Прохід після кожного 2-го місця в ряду (логіка для grid-cols-5) */}
                                            {seat > 1 && (seat - 1) % 2 === 0 && (seat - 1) % 4 !== 0 && <div className="w-6"></div>}
                                            
                                            <button
                                                disabled={isOccupied}
                                                onClick={() => setSelectedSeat(seat)}
                                                className={cn(
                                                    "w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold transition-all shadow-sm",
                                                    isOccupied 
                                                        ? "bg-red-100 text-red-400 cursor-not-allowed border border-red-200" 
                                                        : isSelected 
                                                            ? "bg-primary text-primary-foreground shadow-md scale-110 ring-2 ring-offset-1 ring-primary" 
                                                            : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
                                                )}
                                            >
                                                {seat}
                                            </button>
                                        </React.Fragment>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Легенда */}
                        <div className="mt-6 flex gap-6 text-xs text-gray-500 font-medium">
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-white border border-gray-300 rounded"></div> Вільно</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-red-100 border border-red-200 rounded"></div> Зайнято</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-primary rounded"></div> Обрано</div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Права частина: Налаштування та оплата */}
            <div className="w-full md:w-80 flex flex-col gap-4">
                <Card className="border shadow-sm h-full">
                    <CardHeader>
                        <CardTitle className="text-base">Налаштування квитка</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Тип квитка */}
                        <div>
                            <label className="text-sm text-gray-500 mb-2 block font-medium">Категорія пасажира</label>
                            <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-lg">
                                <button 
                                    onClick={() => setTicketType('adult')}
                                    className={cn("flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all", ticketType === 'adult' ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-900")}
                                >
                                    <User className="w-4 h-4"/> Дорослий
                                </button>
                                <button 
                                    onClick={() => setTicketType('child')}
                                    className={cn("flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all", ticketType === 'child' ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-900")}
                                >
                                    <Baby className="w-4 h-4"/> Дитячий
                                </button>
                            </div>
                        </div>

                        <div className="border-t pt-4 space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-500 flex items-center gap-2"><Armchair className="w-4 h-4"/> Обране місце:</span>
                                <span className="font-bold text-lg">{selectedSeat || '-'}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-500">До сплати:</span>
                                <span className="text-2xl font-bold text-primary">{finalPrice.toFixed(0)} грн</span>
                            </div>
                        </div>

                        <Button 
                            className="w-full h-12 text-lg font-semibold mt-auto" 
                            disabled={!selectedSeat || isLoading}
                            onClick={handleBook}
                        >
                            {isLoading ? <Loader2 className="animate-spin mr-2"/> : null}
                            Забронювати
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

export default Tickets