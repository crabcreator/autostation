'use client'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { TabsContent } from '@/components/ui/tabs'
import { ChevronDown, Plus, RotateCcw, X, Save, Loader2 } from 'lucide-react'
import React, { useState, useMemo } from 'react'
import DepsTable, { DepartureWithRoute } from '../DepsTable/DepsTable'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createDepartureAction } from '@/app/actions'
import { toast } from 'sonner'
import { Route, Schedule, Vehicle } from '@/app/types' 

interface DeparturesTabProps {
    departures: DepartureWithRoute[]
    routes: Route[]
    schedules: Schedule[]
    vehicles: Vehicle[]
}

const DeparturesTab = ({ departures, routes, schedules, vehicles }: DeparturesTabProps) => {

    const [date, setDate] = useState<Date | undefined>(new Date())
    const [isVisible, setIsVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const [formData, setFormData] = useState({
        departure_datetime: '',
        route_id: '',
        schedule_id: '',
        vehicle_id: ''
    })

    const filteredSchedules = useMemo(() => {
        if (!formData.route_id) return [];
        const routeIdNum = parseInt(formData.route_id);
        return schedules.filter(s => s.route_id === routeIdNum);
    }, [formData.route_id, schedules]);


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        const result = await createDepartureAction(formData);

        if (result.success) {
            setFormData({
                departure_datetime: '',
                route_id: '',
                schedule_id: '',
                vehicle_id: ''
            });
            setIsVisible(false);
            toast.success(result.message)
        } else {
            toast.error(result.message);
        }
        setIsLoading(false);
    }

    return (
        <TabsContent value='departures' className='flex flex-col gap-4'>
            <div className="flex justify-between items-center">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline">Дата <ChevronDown className="ml-2 h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='start'>
                        <Calendar
                            mode="single"
                            selected={date}
                            onSelect={setDate}
                            captionLayout="dropdown"
                        />
                        <div className='flex justify-center pb-3'>
                            <Button
                                variant='ghost'
                                size="sm"
                                onClick={() => setDate(new Date())}
                            >
                                Скинути <RotateCcw className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <DepsTable departures={departures} search='' date={date} />

            <div className='flex justify-center'>
                <Button variant='outline' onClick={() => setIsVisible(!isVisible)}>
                    <Plus className="mr-2 h-4 w-4" />Додати відправлення
                </Button>
            </div>

            <div className={`grid transition-all duration-300 ease-in-out ${isVisible ? "grid-rows-[1fr] opacity-100 mt-5" : "grid-rows-[0fr] opacity-0 mt-0"
                }`}>
                <div className="overflow-hidden p-1">
                    <Card>
                        <CardHeader className='flex justify-between items-center flex-row space-y-0 pb-2'>
                            <CardTitle>Додати відправлення</CardTitle>
                            <Button variant="ghost" size="icon" onClick={() => setIsVisible(false)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                                    <Field>
                                        <FieldLabel>Дата та час</FieldLabel>
                                        <Input
                                            type="datetime-local"
                                            required
                                            value={formData.departure_datetime}
                                            onChange={(e) => setFormData({ ...formData, departure_datetime: e.target.value })}
                                        />
                                    </Field>

                                    <Field>
                                        <FieldLabel>Маршрут</FieldLabel>
                                        <Select 
                                            value={formData.route_id} 
                                            onValueChange={(val) => {
                                                setFormData({ ...formData, route_id: val, schedule_id: '' })
                                            }}
                                        >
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
                                    </Field>

                                    <Field>
                                        <FieldLabel>Розклад</FieldLabel>
                                        <Select 
                                            value={formData.schedule_id} 
                                            onValueChange={(val) => setFormData({ ...formData, schedule_id: val })}
                                            disabled={!formData.route_id}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder={formData.route_id ? "Оберіть розклад" : "Спочатку оберіть маршрут"} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {filteredSchedules.map((sch) => (
                                                    <SelectItem key={sch.id} value={String(sch.id)}>
                                                        {sch.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </Field>

                                    <Field>
                                        <FieldLabel>Транспорт</FieldLabel>
                                        <Select value={formData.vehicle_id} onValueChange={(val) => setFormData({ ...formData, vehicle_id: val })}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Оберіть транспорт" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {vehicles.map((v) => (
                                                    <SelectItem key={v.id} value={String(v.id)}>
                                                        {v.name} ({v.seats} місць)
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </Field>
                                </div>

                                <div className="flex justify-end pt-2">
                                    <Button type="submit" disabled={isLoading}>
                                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                        Зберегти
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </TabsContent>
    )
}

export default DeparturesTab