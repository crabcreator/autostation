'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Search, Loader2 } from 'lucide-react';
import Tickets from '../Tickets/Tickets';
import { allSeats, getAvailableSeats } from '@/app/actions';
import { basePrice, stationGapPrice } from '@/lib/constants.json';

type Stop = {
    schedule_stops: {
        id: number;
        station_id: number | null;
        arrival_time: string | null;
        departure_time: string | null;
    };
    stations: {
        name: string | null;
    } | null;
}

type Props = {
    depId: number;
    dateStr: string;
    routeId: number;
    routeName: string | null;
    departureTime: string | null;
    arrivalTime: string | null;
    scheduleStops: Stop[];
    vehicleId: number;
}

const DepartureClient = ({ depId, dateStr, routeId, routeName, departureTime, arrivalTime, scheduleStops, vehicleId }: Props) => {
    
    const [selectedStops, setSelectedStops] = useState<number[]>([]);
    const [isVisible, setIsVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [seats, setSeats] = useState<allSeats>();
    const [calculatedPrice, setCalculatedPrice] = useState(0);
    const [tripTimes, setTripTimes] = useState<{dep: string, arr: string} | null>(null);

    const getStopIndex = (stationId: number) => {
        return scheduleStops.findIndex(s => s.schedule_stops.station_id === stationId);
    }

    const handleCheckboxChange = (stopId: number) => {
        setIsVisible(false);
        if (selectedStops.includes(stopId)) {
            setSelectedStops(selectedStops.filter(id => id !== stopId));
        } else {
            if (selectedStops.length < 2) {
                setSelectedStops([...selectedStops, stopId]);
            } else {
                setSelectedStops([...selectedStops.slice(0, -1), stopId])
            }
        }
    }

    const searchTickets = async () => {
        const sortedStops = [...selectedStops].sort((a, b) => {
             const indexA = getStopIndex(a);
             const indexB = getStopIndex(b);
             return indexA - indexB;
        });
        
        setSelectedStops(sortedStops);

        const stopFrom = scheduleStops.find(stop => stop.schedule_stops.station_id === sortedStops[0]);
        const stopTo = scheduleStops.find(stop => stop.schedule_stops.station_id === sortedStops[1]);

        if(!stopFrom || !stopTo || !stopFrom.schedule_stops.departure_time || !stopTo.schedule_stops.arrival_time) {
            alert("Помилка вибору станцій");
            return;
        }

        setIsLoading(true);

        const indexFrom = getStopIndex(sortedStops[0]);
        const indexTo = getStopIndex(sortedStops[1]);
        const price = basePrice + (stationGapPrice * Math.abs(indexFrom - indexTo));
        setCalculatedPrice(price);
        
        setTripTimes({
            dep: stopFrom.schedule_stops.departure_time,
            arr: stopTo.schedule_stops.arrival_time
        });

        const allSeatsData = await getAvailableSeats({
            depId, 
            passengerDepartureTime: stopFrom.schedule_stops.departure_time, 
            passengerArrivalTime: stopTo.schedule_stops.arrival_time, 
            selectedStops: sortedStops, 
            vehicleId
        });
        
        setSeats(allSeatsData);
        setIsVisible(true);
        setIsLoading(false);

        setTimeout(() => {
            const targetElement = document.getElementById('target');
            if(targetElement !== null) {    
                targetElement.scrollIntoView({ behavior: 'smooth' });
            }
        }, 100)
    }

    const isButtonDisabled = selectedStops.length !== 2;

    return (
        <div className='flex flex-col w-full max-w-4xl px-4'>
            <Card>
                <CardHeader>
                    <CardTitle>Відправлення №{depId}</CardTitle>
                    <CardDescription>{dateStr}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div>
                            <div className='font-semibold'>Загальний маршрут:</div>
                            <div>{departureTime} - {arrivalTime}</div>
                            <div className='text-sm text-gray-500'>№{routeId}: {routeName}</div>
                        </div>
                    </div>
                    
                    <div className='text-center font-medium my-2'>Станції маршруту</div>
                    
                    <Table className='text-base'>
                        <TableCaption>Виберіть <b>дві</b> станції (звідки і куди)</TableCaption>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[50px]">Обрати</TableHead>
                                <TableHead>Назва станції</TableHead>
                                <TableHead>Прибуття</TableHead>
                                <TableHead>Відправка</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {scheduleStops.length !== 0 ? scheduleStops.map(stop => (
                                <TableRow key={stop.schedule_stops.id} className={selectedStops.includes(stop.schedule_stops.station_id!) ? "bg-muted/50" : ""}>
                                    <TableCell>
                                        <Checkbox 
                                            checked={selectedStops.includes(stop.schedule_stops.station_id!)}
                                            onCheckedChange={() => handleCheckboxChange(stop.schedule_stops.station_id!)}
                                        />
                                    </TableCell>
                                    <TableCell>{stop.stations?.name}</TableCell>
                                    <TableCell>{stop.schedule_stops.arrival_time?.slice(0, 5) || '-'}</TableCell>
                                    <TableCell>{stop.schedule_stops.departure_time?.slice(0, 5) || '-'}</TableCell>
                                </TableRow>
                            )) : <TableRow><TableCell colSpan={4} className="text-center text-red-700 py-4">Станцій не знайдено</TableCell></TableRow>}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className='justify-center'>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span tabIndex={0} className="inline-block cursor-not-allowed">
                                    <Button 
                                        variant="default" 
                                        disabled={isButtonDisabled || isLoading}
                                        className={isButtonDisabled ? "pointer-events-none opacity-50" : ""}
                                        onClick={searchTickets}
                                    >
                                        {isLoading ? <Loader2 className="mr-2 animate-spin"/> : <Search className="mr-2 w-4 h-4" />}
                                        Знайти місця
                                    </Button>
                                </span>
                            </TooltipTrigger>
                            {isButtonDisabled && (
                                <TooltipContent><p>Виберіть станцію посадки та висадки</p></TooltipContent>
                            )}
                        </Tooltip>
                    </TooltipProvider>
                </CardFooter>
            </Card>

            <div 
                className={`transition-all duration-500 ease-in-out ${
                    isVisible 
                    ? "opacity-100 max-h-[1000px] mt-6" 
                    : "opacity-0 max-h-0 overflow-hidden mt-0"
                }`}
                id='target'
            >
                {seats && tripTimes && (
                    <Tickets 
                        depId={depId}
                        routeId={routeId}
                        date={new Date().toISOString()} 
                        displayDate={dateStr}
                        arrivalTime={tripTimes.arr}
                        departureTime={tripTimes.dep}
                        selectedStops={selectedStops}
                        vehicleId={vehicleId}
                        seats={seats} 
                        rawPrice={calculatedPrice}
                    />
                )}
            </div>
        </div>
    )
}

export default DepartureClient