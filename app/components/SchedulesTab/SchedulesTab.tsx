'use client'

import { Button } from '@/components/ui/button'
import { TabsContent } from '@/components/ui/tabs'
import { Plus, X, Save, Loader2 } from 'lucide-react'
import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createScheduleAction } from '@/app/actions'
import { toast } from 'sonner'
import { Schedule, Station, Stop, Route } from '@/app/types'
import ScheduleStopsDialog from './ScheduleStopsDialog'

interface SchedulesTabProps {
    schedules: Schedule[];
    stations: Station[];
    stops: Stop[];
    routes: Route[];
}

const SchedulesTab = ({ schedules, stations, stops, routes }: SchedulesTabProps) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    
    const [name, setName] = useState('');
    const [routeId, setRouteId] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!name || !routeId) {
            toast.error("Заповніть назву та оберіть маршрут");
            return;
        }

        setIsLoading(true);
        const res = await createScheduleAction({ name, routeId });
        
        if (res.success) {
            toast.success(res.message);
            setIsVisible(false);
            setName('');
            setRouteId('');
        } else {
            toast.error(res.message);
        }
        setIsLoading(false);
    }

    return (
        <TabsContent value='schedules' className='flex flex-col gap-4'>
            
            <div className="grid gap-3">
                {schedules.map(sch => (
                    <Card key={sch.id} className="flex flex-row items-center justify-between p-4">
                        <div className='flex flex-col'>
                            <span className="font-medium">{sch.name}</span>
                            <span className="text-xs text-muted-foreground">
                                Маршрут: {routes.find(r => r.id === sch.route_id)?.name || 'Невідомий'}
                            </span>
                        </div>
                        
                        <ScheduleStopsDialog 
                            scheduleId={sch.id} 
                            scheduleName={sch.name}
                            stops={stops} 
                            allStations={stations}
                        />
                    </Card>
                ))}
            </div>

            <div className='flex justify-center mt-4'>
                <Button variant='outline' onClick={() => setIsVisible(!isVisible)}>
                    <Plus className="mr-2 h-4 w-4"/> Створити новий розклад
                </Button>
            </div>

            <div className={`transition-all duration-300 ${isVisible ? 'opacity-100 mt-2' : 'opacity-0 h-0 overflow-hidden'}`}>
                <Card>
                    <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                        <CardTitle>Новий розклад</CardTitle>
                        <X className='cursor-pointer' onClick={() => setIsVisible(false)} />
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Поле назви */}
                                <div className="space-y-2">
                                    <Label>Назва розкладу</Label>
                                    <Input 
                                        value={name} 
                                        onChange={e => setName(e.target.value)} 
                                        placeholder="Напр. Ранковий / Вихідного дня" 
                                        required 
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Маршрут</Label>
                                    <Select value={routeId} onValueChange={setRouteId} required>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Оберіть маршрут" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {routes.map((route) => (
                                                <SelectItem key={route.id} value={String(route.id)}>
                                                    {route.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <Button type="submit" disabled={isLoading}>
                                    {isLoading ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4"/>} 
                                    Зберегти
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </TabsContent>
    )
}

export default SchedulesTab