'use client'

import React, { useState, useMemo } from 'react'
import { MapPin, CalendarDays, Search, X, Loader2, Bus, ArrowRight, User, Baby, Armchair } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { childMultiplier, adultMultiplier } from '@/lib/constants.json'
// Імпортуємо reserveSeatAction
import { searchTicketsAction, getAvailableSeats, reserveSeatAction, SearchResult } from '@/app/actions'


type Station = {
    id: number;
    name: string | null;
    address: string | null;
}

interface RouteSelectProps {
    stations: Station[]
}

const RouteSelect = ({ stations }: RouteSelectProps) => {
    const router = useRouter();

    // --- Search States ---
    const [fromValue, setFromValue] = useState('');
    const [toValue, setToValue] = useState('');
    const [fromId, setFromId] = useState<number | null>(null);
    const [toId, setToId] = useState<number | null>(null);
    const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [isFromFocused, setIsFromFocused] = useState(false);
    const [isToFocused, setIsToFocused] = useState(false);
    
    // --- UI States ---
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertConfig, setAlertConfig] = useState({ title: '', description: '' });
    const [isVisible, setIsVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

    // === Selection States ===
    const [selectedDepartureId, setSelectedDepartureId] = useState<number | null>(null);
    const [occupiedSeats, setOccupiedSeats] = useState<number[]>([]);
    const [totalSeatsCount, setTotalSeatsCount] = useState<number>(0);
    const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
    const [ticketType, setTicketType] = useState<'adult' | 'child'>('adult');
    const [isSeatLoading, setIsSeatLoading] = useState(false);
    // Додаємо стан завантаження для кнопки бронювання
    const [isBookingLoading, setIsBookingLoading] = useState(false); 


    // --- Filtering Logic ---
    const filteredStationsFrom = useMemo(() => {
        let list = stations;
        if (fromValue) list = list.filter(s => (s.name?.toLowerCase().includes(fromValue.toLowerCase())) || (s.address?.toLowerCase().includes(fromValue.toLowerCase())));
        if (toId) list = list.filter(s => s.id !== toId);
        return list;
    }, [stations, fromValue, toId]);

    const filteredStationsTo = useMemo(() => {
        let list = stations;
        if (toValue) list = list.filter(s => (s.name?.toLowerCase().includes(toValue.toLowerCase())) || (s.address?.toLowerCase().includes(toValue.toLowerCase())));
        if (fromId) list = list.filter(s => s.id !== fromId);
        return list;
    }, [stations, toValue, fromId]);

    // --- Handlers ---
    const handleSelectStation = (type: 'from' | 'to', station: Station) => {
        if (type === 'from') { setFromValue(station.name || ''); setFromId(station.id); setIsFromFocused(false); } 
        else { setToValue(station.name || ''); setToId(station.id); setIsToFocused(false); }
        setIsVisible(false);
        setSelectedDepartureId(null);
    };

    const handleSearch = async () => {
        if(!fromId || !toId) { setAlertConfig({ title: "Неповні дані", description: "Оберіть станції." }); setIsAlertOpen(true); return; }
        if (fromId === toId) { setAlertConfig({ title: "Помилка", description: "Станції однакові." }); setIsAlertOpen(true); return; }

        setIsLoading(true);
        setIsVisible(false);
        setSelectedDepartureId(null);

        const res = await searchTicketsAction({ fromId, toId, date });

        if (res.success && res.data) {
            setSearchResults(res.data);
            setIsVisible(true);
        } else {
            setAlertConfig({ title: "Помилка", description: "Не вдалося отримати дані." });
            setIsAlertOpen(true);
        }
        setIsLoading(false);
    };

    const handleExpandSelection = async (ticket: SearchResult) => {
        if (selectedDepartureId === ticket.departureId) {
            setSelectedDepartureId(null);
            return;
        }

        setSelectedDepartureId(ticket.departureId);
        setSelectedSeat(null);
        setTicketType('adult');
        setIsSeatLoading(true);
        
        // Тут ми передаємо ті самі станції, що обрані в пошуку
        const res = await getAvailableSeats({
            depId: ticket.departureId,
            passengerDepartureTime: ticket.depTime, 
            passengerArrivalTime: ticket.arrTime,
            // selectedStops тут вже не потрібні для getAvailableSeats, але залишаємо для сумісності, якщо ви не прибрали їх з аргументів функції
            selectedStops: [fromId!, toId!],
            vehicleId: ticket.vehicleId
        });

        if (res) {
            setOccupiedSeats(res.occupiedSeats);
            setTotalSeatsCount(res.totalSeats);
        }
        
        setIsSeatLoading(false);
    };

    const handleConfirmBooking = async (ticket: SearchResult) => {
        if (!selectedSeat || !fromId || !toId) return;

        setIsBookingLoading(true);

        const finalPrice = ticketType === 'child' ? ticket.price * childMultiplier : ticket.price * adultMultiplier;

        // 1. Створюємо резерв у базі даних
        const res = await reserveSeatAction({
            depId: ticket.departureId,
            seat: selectedSeat,
            vehicleId: ticket.vehicleId, // Беремо з результату пошуку
            station1: fromId,
            station2: toId,
            routeId: ticket.routeId,     // Беремо з результату пошуку
            price: finalPrice
        });

        if (res.success && res.ticketId) {
            // 2. Якщо успішно -> переходимо на сторінку оплати з параметрами квитка
            const query = new URLSearchParams({
                ticketId: res.ticketId.toString(),
                expiresAt: res.expiresAt!,
                
                // Параметри для відображення
                depId: ticket.departureId.toString(),
                price: finalPrice.toString(),
                seat: selectedSeat.toString(),
                station1: fromId.toString(),
                station2: toId.toString(),
                type: ticketType
            }).toString();

            router.push(`/ticket?${query}`);
        } else {
            // 3. Якщо помилка (хтось зайняв)
            setAlertConfig({ 
                title: "Помилка бронювання", 
                description: res.message || "Не вдалося зарезервувати місце. Спробуйте інше." 
            });
            setIsAlertOpen(true);
            
            // Оновлюємо список зайнятих місць, щоб показати актуальну картину
            handleExpandSelection(ticket);
        }
        
        setIsBookingLoading(false);
    }

    return (
        <div className="max-w-4xl mx-auto"> 
            <div className="bg-white p-2 rounded-xl shadow-xl border border-gray-100 mb-4 relative z-10">
                <div className="flex flex-col md:flex-row gap-2">
                    {/* ... (INPUTS FROM/TO/DATE IDENTICAL TO YOUR CODE) ... */}
                    {/* FROM */}
                    <div className="relative flex-1 group">
                         <div className="flex items-center px-4 py-3 bg-gray-50 rounded-lg group-focus-within:bg-white group-focus-within:ring-2 ring-primary/20 transition-all">
                            <MapPin className="text-gray-400 mr-3 w-5 h-5" />
                            <div className="flex flex-col w-full">
                                <label className="text-xs text-gray-500 font-medium">Звідки</label>
                                <input className="bg-transparent outline-none w-full text-gray-800 placeholder-gray-400 font-medium"
                                    type="text" placeholder="Місто" value={fromValue}
                                    onChange={(e) => { setFromValue(e.target.value); setFromId(null); }}
                                    onFocus={() => setIsFromFocused(true)}
                                    onBlur={() => setTimeout(() => setIsFromFocused(false), 150)}
                                />
                            </div>
                        </div>
                        {isFromFocused && (
                            <div className="absolute z-50 top-full left-0 mt-2 w-full bg-white rounded-lg shadow-2xl border border-gray-100 max-h-60 overflow-y-auto">
                                {filteredStationsFrom.map(s => (
                                    <div key={s.id} onMouseDown={(e) => e.preventDefault()} onClick={() => handleSelectStation('from', s)}
                                        className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-0 transition-colors">
                                        <div className="font-medium text-gray-800">{s.name}</div>
                                        <div className="text-xs text-gray-400 mt-0.5">{s.address}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    
                    <div className='hidden md:block w-px bg-gray-200 my-2'></div>
                    
                    {/* TO */}
                    <div className="relative flex-1 group">
                        <div className="flex items-center px-4 py-3 bg-gray-50 rounded-lg group-focus-within:bg-white group-focus-within:ring-2 ring-primary/20 transition-all">
                            <MapPin className="text-gray-400 mr-3 w-5 h-5" />
                            <div className="flex flex-col w-full">
                                <label className="text-xs text-gray-500 font-medium">Куди</label>
                                <input className="bg-transparent outline-none w-full text-gray-800 placeholder-gray-400 font-medium"
                                    type="text" placeholder="Місто" value={toValue}
                                    onChange={(e) => { setToValue(e.target.value); setToId(null); }}
                                    onFocus={() => setIsToFocused(true)}
                                    onBlur={() => setTimeout(() => setIsToFocused(false), 150)}
                                />
                            </div>
                        </div>
                         {isToFocused && (
                            <div className="absolute z-50 top-full left-0 mt-2 w-full bg-white rounded-lg shadow-2xl border border-gray-100 max-h-60 overflow-y-auto">
                                {filteredStationsTo.map(s => (
                                    <div key={s.id} onMouseDown={(e) => e.preventDefault()} onClick={() => handleSelectStation('to', s)}
                                        className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-0 transition-colors">
                                        <div className="font-medium text-gray-800">{s.name}</div>
                                        <div className="text-xs text-gray-400 mt-0.5">{s.address}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className='hidden md:block w-px bg-gray-200 my-2'></div>

                    {/* DATE */}
                    <div className="relative w-full md:w-48 group">
                         <div className="flex items-center px-4 py-3 bg-gray-50 rounded-lg group-focus-within:bg-white group-focus-within:ring-2 ring-primary/20 transition-all h-full">
                            <CalendarDays className="text-gray-400 mr-3 w-5 h-5" />
                            <div className="flex flex-col w-full">
                                <label className="text-xs text-gray-500 font-medium">Дата</label>
                                <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
                                    className="bg-transparent outline-none w-full text-gray-800 font-medium uppercase text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    <Button onClick={handleSearch} disabled={isLoading}
                        className="h-auto py-4 md:py-0 px-8 text-lg font-medium shadow-lg hover:shadow-xl transition-all">
                        {isLoading ? <Loader2 className="animate-spin w-5 h-5"/> : <Search className="w-5 h-5 mr-2" />}
                        Знайти
                    </Button>
                </div>
            </div>

            <div className={`transition-all duration-500 ease-in-out ${isVisible ? 'opacity-100 max-h-[2000px] mt-4' : 'opacity-0 max-h-0 overflow-hidden mt-0'}`}>
                <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-lg ring-1 ring-gray-200">
                    <CardHeader className='flex flex-row items-center justify-between pb-2 border-b border-gray-100'>
                        <CardTitle className="text-xl text-gray-800 flex items-center gap-2">
                            <Bus className="w-5 h-5 text-primary"/>
                            Знайдено рейсів: {searchResults.length}
                        </CardTitle>
                        <X className='cursor-pointer text-gray-400 hover:text-gray-600 transition-colors' onClick={() => setIsVisible(false)} />
                    </CardHeader>
                    
                    <CardContent className="p-4 bg-gray-50/50 max-h-[600px] overflow-y-auto">
                        {searchResults.length > 0 ? (
                            <div className="space-y-3">
                                {searchResults.map((ticket) => {
                                    const isSelected = selectedDepartureId === ticket.departureId;
                                    const finalPrice = ticketType === 'child' ? ticket.price * childMultiplier : ticket.price * adultMultiplier;
                                    
                                    return (
                                    <div key={ticket.departureId} className={`bg-white rounded-lg border shadow-sm transition-all overflow-hidden ${isSelected ? 'ring-2 ring-primary border-transparent' : 'border-gray-100 hover:shadow-md'}`}>
                                        
                                        <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-1">
                                                    <div className="text-2xl font-bold text-gray-800">{ticket.depTime.slice(0,5)}</div>
                                                    <ArrowRight className="text-gray-400 w-4 h-4"/>
                                                    <div className="text-2xl font-bold text-gray-800">{ticket.arrTime.slice(0,5)}</div>
                                                </div>
                                                <div className="text-sm text-gray-500">{ticket.routeName}</div>
                                                <div className="text-xs text-gray-400 mt-1">{ticket.vehicleName} • Всього місць: {ticket.seats}</div>
                                            </div>
                                            <div className="flex flex-col items-end gap-2 min-w-[120px]">
                                                <div className="text-xl font-bold text-primary">{finalPrice.toFixed(0)} грн</div>
                                                <Button 
                                                    size="sm" 
                                                    variant={isSelected ? "secondary" : "default"}
                                                    onClick={() => handleExpandSelection(ticket)}
                                                >
                                                    {isSelected ? "Згорнути" : "Вибрати місце"}
                                                </Button>
                                            </div>
                                        </div>

                                        {/* === EXPANDED SELECTION AREA === */}
                                        <div className={`bg-gray-50 border-t border-gray-100 transition-all duration-300 ${isSelected ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                                            <div className="p-4">
                                                {isSeatLoading ? (
                                                    <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary"/></div>
                                                ) : (
                                                    <div className="flex flex-col md:flex-row gap-8">
                                                        
                                                        {/* SEAT MAP */}
                                                        <div className="flex-1">
                                                            <h4 className="font-semibold mb-3 text-sm text-gray-700">Оберіть місце</h4>
                                                            <div className="bg-white p-4 rounded-lg border border-gray-200 inline-block">
                                                                <div className="flex justify-center mb-2 text-xs text-gray-400 uppercase tracking-wider">Водій</div>
                                                                <div className="grid grid-cols-5 gap-2">
                                                                    {Array.from({ length: totalSeatsCount }, (_, i) => i + 1).map((seatNum) => {
                                                                        const isOccupied = occupiedSeats.includes(seatNum);
                                                                        const isCurrent = selectedSeat === seatNum;
                                                                        
                                                                        return (
                                                                           <React.Fragment key={seatNum}>
                                                                               {seatNum > 1 && (seatNum - 1) % 2 === 0 && (seatNum - 1) % 4 !== 0 && <div className="w-8"></div>}
                                                                               
                                                                                <button
                                                                                    disabled={isOccupied}
                                                                                    onClick={() => setSelectedSeat(seatNum)}
                                                                                    className={cn(
                                                                                        "w-8 h-8 rounded-md flex items-center justify-center text-xs font-medium transition-all",
                                                                                        isOccupied 
                                                                                            ? "bg-red-100 text-red-400 cursor-not-allowed" 
                                                                                            : isCurrent 
                                                                                                ? "bg-primary text-primary-foreground shadow-md scale-110" 
                                                                                                : "bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200"
                                                                                    )}
                                                                                >
                                                                                    {seatNum}
                                                                                </button>
                                                                           </React.Fragment>
                                                                        );
                                                                    })}
                                                                </div>
                                                                <div className="mt-4 flex gap-4 text-xs text-gray-500 justify-center">
                                                                    <div className="flex items-center gap-1"><div className="w-3 h-3 bg-gray-100 border border-gray-300 rounded"></div> Вільно</div>
                                                                    <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-100 rounded"></div> Зайнято</div>
                                                                    <div className="flex items-center gap-1"><div className="w-3 h-3 bg-primary rounded"></div> Обрано</div>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* CONTROLS */}
                                                        <div className="w-full md:w-64 flex flex-col gap-4">
                                                            <div>
                                                                <h4 className="font-semibold mb-3 text-sm text-gray-700">Тип квитка</h4>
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

                                                            <div className="bg-white p-4 rounded-lg border border-gray-200 mt-auto shadow-sm">
                                                                <div className="flex justify-between items-center mb-2">
                                                                    <span className="text-sm text-gray-500 flex items-center gap-1"><Armchair className="w-4 h-4"/> Місце:</span>
                                                                    <span className="font-bold text-lg">{selectedSeat || '-'}</span>
                                                                </div>
                                                                <div className="flex justify-between items-center mb-4 pt-2 border-t border-gray-100">
                                                                    <span className="text-sm text-gray-500">До сплати:</span>
                                                                    <span className="text-xl font-bold text-primary">{finalPrice.toFixed(0)} грн</span>
                                                                </div>
                                                                <Button 
                                                                    className="w-full font-bold" 
                                                                    disabled={!selectedSeat || isBookingLoading}
                                                                    onClick={() => handleConfirmBooking(ticket)}
                                                                >
                                                                    {isBookingLoading ? <Loader2 className="animate-spin mr-2"/> : null}
                                                                    Бронювати
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                    </div>
                                )})}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-gray-500">На жаль, рейсів на цю дату не знайдено.</div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{alertConfig.title}</AlertDialogTitle>
                        <AlertDialogDescription>{alertConfig.description}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Зрозуміло</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default RouteSelect