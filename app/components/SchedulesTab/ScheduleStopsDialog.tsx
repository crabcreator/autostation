'use client'

import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Trash2, Plus, Clock, Loader2 } from 'lucide-react'
import { addScheduleStopAction, deleteScheduleStopAction } from '@/app/actions'
import { toast } from 'sonner'
import { Stop } from '@/app/types'

// Типи (прості)
type Station = { id: number; name: string | null }

interface Props {
    scheduleId: number;
    scheduleName: string | null;
    stops: Stop[];
    allStations: Station[];
}

const ScheduleStopsDialog = ({ scheduleId, scheduleName, stops, allStations }: Props) => {
    const myStops = stops.filter(s => s.schedule_id === scheduleId)
                         .sort((a, b) => (a.arrival_time || '').localeCompare(b.arrival_time || ''));

    const [isLoading, setIsLoading] = useState(false);
    const [newStop, setNewStop] = useState({
        station_id: '',
        arrival_time: '',
        departure_time: ''
    });

    const handleAdd = async () => {
        setIsLoading(true);
        const res = await addScheduleStopAction({
            schedule_id: scheduleId,
            ...newStop
        });
        
        if (res.success) {
            toast.success(res.message);
            setNewStop({ station_id: '', arrival_time: '', departure_time: '' }); // Очистка
        } else {
            toast.error(res.message);
        }
        setIsLoading(false);
    }

    const handleDelete = async (id: number) => {
        const res = await deleteScheduleStopAction(id);
        if (res.success) toast.success(res.message);
        else toast.error(res.message);
    }

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Clock className="w-4 h-4 mr-2"/> Зупинки
                </Button>
                {/* <Button variant='outline'>
                    <Trash2 className='cursor-pointer' size='18' color='var(--color-red-400)' />
                </Button> */}
            </DialogTrigger>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Редагування зупинок: {scheduleName}</DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    {/* Таблиця існуючих зупинок */}
                    <div className="border rounded-md overflow-hidden">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Станція</TableHead>
                                    <TableHead>Прибуття</TableHead>
                                    <TableHead>Відправлення</TableHead>
                                    <TableHead className="w-[50px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {myStops.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                                            Зупинок ще немає
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    myStops.map((stop) => (
                                        <TableRow key={stop.id}>
                                            <TableCell className="font-medium">{stop.station_name}</TableCell>
                                            <TableCell>{stop.arrival_time?.slice(0, 5)}</TableCell>
                                            <TableCell>{stop.departure_time?.slice(0, 5)}</TableCell>
                                            <TableCell>
                                                <Button variant="ghost" size="icon" onClick={() => handleDelete(stop.id)}>
                                                    <Trash2 className="w-4 h-4 text-destructive" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Форма додавання нової */}
                    <div className="bg-muted/20 p-4 rounded-md border grid gap-4">
                        <h4 className="font-medium flex items-center gap-2"><Plus className="w-4 h-4"/> Додати зупинку</h4>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="md:col-span-2 space-y-1">
                                <Label>Станція</Label>
                                <Select 
                                    value={newStop.station_id} 
                                    onValueChange={(val) => setNewStop({...newStop, station_id: val})}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Оберіть станцію" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {allStations.map(s => (
                                            <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label>Прибуття</Label>
                                <Input 
                                    type="time" 
                                    value={newStop.arrival_time} 
                                    onChange={(e) => setNewStop({...newStop, arrival_time: e.target.value})}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label>Відправлення</Label>
                                <Input 
                                    type="time" 
                                    value={newStop.departure_time} 
                                    onChange={(e) => setNewStop({...newStop, departure_time: e.target.value})}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button onClick={handleAdd} disabled={isLoading}>
                                {isLoading ? <Loader2 className="animate-spin mr-2"/> : null} Додати
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default ScheduleStopsDialog