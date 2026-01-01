'use client'

import { Button } from '@/components/ui/button'
import { TabsContent } from '@/components/ui/tabs'
import { Plus, X, Save, Loader2, Trash2 } from 'lucide-react'
import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createVehicleAction, deleteVehicleAction } from '@/app/actions'
import { toast } from 'sonner'
import { Vehicle } from '@/app/types'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'

const VehiclesTab = ({ vehicles }: { vehicles: Vehicle[] }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({ name: '', seats: 0 });
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [vehicleToDelete, setVehicleToDelete] = useState<number | null>(null);
    
    const confirmDelete = (vehicleId: number) => {
        setVehicleToDelete(vehicleId);
        setIsAlertOpen(true);
    }
    
    const handleDelete = async () => {
        if (vehicleToDelete !== null) {
            const res = await deleteVehicleAction(vehicleToDelete);
            if (res.success) {
                toast.success(res.message);
            } else {
                toast.error(res.message);
            }
            setIsAlertOpen(false);
            setVehicleToDelete(null);
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        const res = await createVehicleAction(formData);
        if (res.success) {
            toast.success(res.message);
            setIsVisible(false);
            setFormData({ name: '', seats: 0 });
        } else {
            toast.error(res.message);
        }
        setIsLoading(false);
    }

    return (
        <TabsContent value='vehicles' className='flex flex-col gap-4'>
            <Table>
                <TableHeader>
                    <TableRow className='hover:bg-white'>
                        <TableHead>№</TableHead>
                        <TableHead>Назва</TableHead>
                        <TableHead>К-сть місць</TableHead>
                        <TableHead></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {vehicles.map(v => 
                        <TableRow key={v.id}>
                            <TableCell>{v.id}</TableCell>
                            <TableCell>{v.name}</TableCell>
                            <TableCell>{v.seats}</TableCell>
                            <TableCell><Trash2 onClick={() => confirmDelete(v.id)} className='cursor-pointer' size='18' color='var(--color-red-400)' /></TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            <div className='flex justify-center'>
                <Button variant='outline' onClick={() => setIsVisible(!isVisible)}>
                    <Plus className="mr-2 h-4 w-4"/> Додати авто
                </Button>
            </div>

            <div className={`transition-all duration-300 ${isVisible ? 'opacity-100 mt-2' : 'opacity-0 h-0 overflow-hidden'}`}>
                <Card>
                    <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                        <CardTitle>Нове авто</CardTitle>
                        <X className='cursor-pointer' onClick={() => setIsVisible(false)} />
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Назва авто</Label>
                                    <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Автобус Х" required />
                                </div>
                                <div className="space-y-2">
                                    <Label>Кількість місць</Label>
                                    <Input type='number' value={formData.seats} onChange={e => setFormData({...formData, seats: Number(e.target.value)})} required />
                                </div>
                            </div>
                            <div className='flex justify-end'>
                                <Button type="submit" disabled={isLoading}>
                                    {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2 h-4 w-4"/>} Зберегти
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Ви впевнені?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Це остаточно видалить цей транспортний засіб. Цю дію неможливо скасувати.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setVehicleToDelete(null)}>Скасувати</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className=' bg-destructive hover:bg-destructive/75'>Видалити</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </TabsContent>
    )
}

export default VehiclesTab