'use client'

import { Button } from '@/components/ui/button'
import { TabsContent } from '@/components/ui/tabs'
import { Plus, X, Save, Loader2, Trash2 } from 'lucide-react'
import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createRouteAction, deleteRouteAction } from '@/app/actions'
import { toast } from 'sonner'
import { Route } from '@/app/types'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'

const RoutesTab = ({ routes }: { routes: Route[] }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [name, setName] = useState('');
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [routeToDelete, setRouteToDelete] = useState<number | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        const res = await createRouteAction({ name });
        if (res.success) {
            toast.success(res.message);
            setIsVisible(false);
            setName('');
        } else {
            toast.error(res.message);
        }
        setIsLoading(false);
    }

    const confirmDelete = (routeId: number) => {
        setRouteToDelete(routeId);
        setIsAlertOpen(true);
    }

    const handleDelete = async () => {
        if (routeToDelete !== null) {
            const res = await deleteRouteAction(routeToDelete);
            if (res.success) {
                toast.success(res.message);
            } else {
                toast.error(res.message);
            }
            setIsAlertOpen(false);
            setRouteToDelete(null);
        }
    }

    return (
        <TabsContent value='routes' className='flex flex-col gap-4'>
            <Table>
                <TableHeader>
                    <TableRow className='hover:bg-white'>
                        <TableHead>№</TableHead>
                        <TableHead>Назва Маршруту</TableHead>
                        <TableHead></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {routes.map(r => <TableRow key={r.id}>
                        <TableCell>{r.id}</TableCell>
                        <TableCell>{r.name}</TableCell>
                        <TableCell><Trash2 onClick={() => confirmDelete(r.id)} className='cursor-pointer' size='18' color='var(--color-red-400)' /></TableCell>
                    </TableRow>
                    )}
                </TableBody>
            </Table>

            <div className='flex justify-center'>
                <Button variant='outline' onClick={() => setIsVisible(!isVisible)}>
                    <Plus className="mr-2 h-4 w-4"/> Додати маршрут
                </Button>
            </div>

            <div className={`transition-all duration-300 ${isVisible ? 'opacity-100 mt-2' : 'opacity-0 h-0 overflow-hidden'}`}>
                <Card>
                    <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                        <CardTitle>Новий маршрут</CardTitle>
                        <X className='cursor-pointer' onClick={() => setIsVisible(false)} />
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="flex gap-4 items-end">
                            <div className="grid w-full gap-1.5">
                                <Label htmlFor="r_name">Назва маршруту</Label>
                                <Input id="r_name" value={name} onChange={e => setName(e.target.value)} placeholder="Напр. Київ - Львів" required />
                            </div>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? <Loader2 className="animate-spin" /> : <Save />} Зберегти
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Ви впевнені?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Це остаточно видалить цей маршрут. Цю дію неможливо скасувати.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setRouteToDelete(null)}>Скасувати</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className=' bg-destructive hover:bg-destructive/75'>Видалити</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </TabsContent>
    )
}

export default RoutesTab