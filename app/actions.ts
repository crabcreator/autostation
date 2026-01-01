'use server'

import { ticketsTable, vehiclesTable, departuresTable, stationsTable, schedulesTable, routesTable, scheduleStopsTable } from "@/src/db/schema";
import { and, eq, gt, gte, lte, or, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/src/db";
import { basePrice, stationGapPrice } from '@/lib/constants.json'

export type TicketProps = {
    depId: number;
    passengerDepartureTime: string | null;
    passengerArrivalTime: string | null;
    selectedStops: number[];
    vehicleId: number;
}

export type allSeats = {
    totalSeats: number;
    occupiedSeats: number[];
}

export type BookingData = {
  depId: number;
  vehicleId: number;
  seat: number;
  routeId: number;
  routeStartDate: string;
  departureTimeStr: string;
  arrivalTimeStr: string;
  passengerDepStationId: number;
  passengerArrStationId: number;
  price: number;
  routeStartTimeStr: string;
}

type NewDepartureData = {
    departure_datetime: string;
    schedule_id: string;
    vehicle_id: string;
}

type NewStopData = {
    schedule_id: number;
    station_id: string; // приходить як рядок з Select
    arrival_time: string;
    departure_time: string;
}

export type SearchResult = {
    departureId: number;
    routeId: number;
    routeName: string | null;
    vehicleId: number;
    vehicleName: string | null;
    depTime: string;
    arrTime: string;
    price: number;
    seats: number | null;
}

export const getAvailableSeats = async ({ depId, passengerDepartureTime, passengerArrivalTime, selectedStops, vehicleId }: TicketProps) => {

    await db.delete(ticketsTable)
        .where(and(
            eq(ticketsTable.booking_status, 'pending'),
            lte(ticketsTable.locked_until, new Date())
        ));

    const departureData = await db.select({ date: departuresTable.departure_datetime })
        .from(departuresTable)
        .where(eq(departuresTable.id, depId));
        
    if (!departureData.length) return { totalSeats: 0, occupiedSeats: [] };

    const baseDate = departureData[0].date;

    const myStartTime = createDateFromTime(baseDate, passengerDepartureTime!);
    const myEndTime = createDateFromTime(baseDate, passengerArrivalTime!);

    const tickets = await db.select()
        .from(ticketsTable)
        .where(eq(ticketsTable.departure_id, depId));

    const occupiedTickets = tickets.filter(ticket => {
        const status = ticket.booking_status?.toLowerCase();
        const isBookingActive = 
            status === 'confirmed' || 
            (status === 'pending' && ticket.locked_until && ticket.locked_until > new Date());

        if (!isBookingActive) return false;
        
        const ticketStart = ticket.departure_date; 
        const ticketEnd = ticket.arrival_date;

        if (!ticketStart || !ticketEnd) return false;

        const isOverlap = (ticketStart.getTime() < myEndTime.getTime()) && 
                          (ticketEnd.getTime() > myStartTime.getTime());

        return isOverlap;
    });

    const seats = (await db.select({value: vehiclesTable.seats})
        .from(vehiclesTable)
        .where(eq(vehiclesTable.id, vehicleId)))[0];

    const occupiedSeats: number[] = occupiedTickets.map(t => t.seat);
    
    return { 
        totalSeats: seats?.value || 0,
        occupiedSeats 
    };
}

const createDateFromTime = (baseDate: Date, timeString: string) => {
    const [hours, minutes, seconds] = timeString.split(':').map(Number);
    const newDate = new Date(baseDate);
    newDate.setUTCHours(hours, minutes, seconds || 0, 0);
    return newDate;
};

export async function reserveSeatAction(data: {
    depId: number, seat: number, vehicleId: number,
    station1: number, station2: number, routeId: number,
    price: number
}) {
    const lockDurationMinutes = 10;
    const lockedUntil = new Date(new Date().getTime() + lockDurationMinutes * 60000);

    try {
        return await db.transaction(async (tx) => {
            const departureData = await tx.select()
                .from(departuresTable)
                .where(eq(departuresTable.id, data.depId));
            
            if (!departureData.length) throw new Error("Рейс не знайдено");
            
            const baseDate = departureData[0].departure_datetime;
            const scheduleId = departureData[0].schedule_id;

            const stops = await tx.select()
                .from(scheduleStopsTable)
                .where(and(
                    eq(scheduleStopsTable.schedule_id, scheduleId),
                    or(
                        eq(scheduleStopsTable.station_id, data.station1),
                        eq(scheduleStopsTable.station_id, data.station2)
                    )
                ));

            const stop1 = stops.find(s => s.station_id === data.station1);
            const stop2 = stops.find(s => s.station_id === data.station2);

            if (!stop1?.departure_time || !stop2?.arrival_time) {
                return { success: false, message: "Помилка розкладу" };
            }

            const ticketDepartureDate = createDateFromTime(baseDate, stop1.departure_time);
            const ticketArrivalDate = createDateFromTime(baseDate, stop2.arrival_time);

            const existing = await tx.select().from(ticketsTable).where(and(
                eq(ticketsTable.departure_id, data.depId),
                eq(ticketsTable.seat, data.seat),
                or(
                    eq(ticketsTable.booking_status, 'confirmed'),
                    and(eq(ticketsTable.booking_status, 'pending'), gt(ticketsTable.locked_until, new Date()))
                )
            ));

            if (existing.length > 0) {
                return { success: false, message: "Місце щойно зайняли" };
            }

            if (ticketArrivalDate < ticketDepartureDate) {
                ticketArrivalDate.setDate(ticketArrivalDate.getDate() + 1);
            }

            const [result] = await tx.insert(ticketsTable).values({
                departure_id: data.depId,
                vehicle_id: data.vehicleId,
                seat: data.seat,
                route_id: data.routeId,
                passenger_departure_station_id: data.station1,
                passenger_arrival_station_id: data.station2,
                cost: data.price.toString(),
                
                departure_date: ticketDepartureDate,
                arrival_date: ticketArrivalDate,
                
                booking_status: 'pending',
                locked_until: lockedUntil
            });
            
            return { 
                success: true, 
                ticketId: result.insertId, 
                expiresAt: lockedUntil.toISOString() 
            };
        });
    } catch (e) {
        console.error(e);
        return { success: false, message: "Помилка сервера" };
    }
}

export async function confirmPaymentAction(ticketId: number) {
    try {
        await db.update(ticketsTable)
            .set({ 
                booking_status: 'confirmed', 
                locked_until: null 
            })
            .where(and(
                eq(ticketsTable.id, ticketId),
                gt(ticketsTable.locked_until, new Date())
            ));
            
        revalidatePath('/admin');
        return { success: true };
    } catch {
        return { success: false, message: "Час вийшов" };
    }
}

// Helper
function createDateTimeString(baseDate: string, targetTime: string, routeStartTime: string) {

    const d = new Date(baseDate);
    
    if (isNaN(d.getTime())) {
        throw new Error("Invalid base date provided");
    }

    if (targetTime < routeStartTime) {
        d.setDate(d.getDate() + 1);
    }

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${targetTime}`;
}

// --- БРОНЮВАННЯ КВИТКА ---
export async function bookTicketAction(data: BookingData) {

    const select = await db.select()
    .from(ticketsTable)
    .where(and(eq(ticketsTable.departure_id, data.depId), eq(ticketsTable.seat, data.seat)));

    const existingTickets = select.find(ticket => {
        return ticket.departure_date?.toLocaleTimeString('uk-UA').includes(data.departureTimeStr) &&
               ticket.arrival_date?.toLocaleTimeString('uk-UA').includes(data.arrivalTimeStr);
    });
    
    console.log(existingTickets);
    
    if(existingTickets) {
        redirect('/error?msg=seatOccupied')
    }
    
    try {
        const departureString = createDateTimeString(data.routeStartDate, data.departureTimeStr, data.routeStartTimeStr);
        const arrivalString = createDateTimeString(data.routeStartDate, data.arrivalTimeStr, data.routeStartTimeStr);

        await db.insert(ticketsTable).values({
            departure_id: data.depId,
            vehicle_id: data.vehicleId,
            seat: data.seat,
            route_id: data.routeId,
            departure_date: sql`${departureString}`,
            arrival_date: sql`${arrivalString}`,     
            cost: data.price.toString(),
            passenger_departure_station_id: data.passengerDepStationId,
            passenger_arrival_station_id: data.passengerArrStationId,
            booking_status: 'confirmed'
        });
    
        console.log(`Booked: Dep ${departureString}, Arr ${arrivalString}`);
    } catch(error) {
        console.error("Database Error:", error);
        // You might want to return an error state here instead of throwing
        redirect('/error')
        
    }
  
    redirect(`/departures/${data.depId}`); 
}

// --- ВІДПРАВЛЕННЯ ---
export async function createDepartureAction(data: NewDepartureData) {
    try {
        if (!data.departure_datetime || !data.schedule_id || !data.vehicle_id) {
            return { success: false, message: "Будь ласка, заповніть всі поля" };
        }

        await db.insert(departuresTable).values({
            departure_datetime: new Date(data.departure_datetime),
            schedule_id: parseInt(data.schedule_id),
            vehicle_id: parseInt(data.vehicle_id),
        });

        revalidatePath('/admin');
        
        return { success: true, message: "Відправлення успішно створено" };

    } catch (error) {
        console.error("Помилка створення відправлення:", error);
        return { success: false, message: "Помилка сервера при збереженні" };
    }
}

// --- МАРШРУТИ ---
export async function createRouteAction(data: { name: string }) {
    if (!data.name) return { success: false, message: "Вкажіть назву маршруту" };
    try {
        await db.insert(routesTable).values({ name: data.name });
        revalidatePath('/admin');
        return { success: true, message: "Маршрут створено" };
    } catch {
        return { success: false, message: "Помилка сервера" };
    }
}

// --- СТАНЦІЇ ---
export async function createStationAction(data: { name: string, address: string }) {
    if (!data.name || !data.address) return { success: false, message: "Заповніть всі поля" };
    try {
        await db.insert(stationsTable).values({ name: data.name, address: data.address });
        revalidatePath('/admin');
        return { success: true, message: "Станцію додано" };
    } catch {
        return { success: false, message: "Помилка сервера" };
    }
}

export async function createVehicleAction(data: { name: string, seats: number }) {
    if (!data.name || !data.seats || data.seats <= 0) return { success: false, message: "Заповніть всі поля" };
    try {
        await db.insert(vehiclesTable).values({ name: data.name, seats: data.seats });
        revalidatePath('/admin');
        return { success: true, message: "Авто додано" };
    } catch {
        return { success: false, message: "Помилка сервера" };
    }
}

// --- РОЗКЛАДИ ---
export async function createScheduleAction(data: { name: string, routeId: string }) {
    if (!data.name|| !data.routeId) {
        return { success: false, message: "Вкажіть назву та маршрут" };
    }

    const routeIdInt = parseInt(data.routeId);

    if (isNaN(routeIdInt)) {
        return { success: false, message: "Некоректний ID маршруту" };
    }

    try {
        await db.select
        await db.insert(schedulesTable).values({ name: data.name, route_id: routeIdInt });
        revalidatePath('/admin');
        return { success: true, message: "Розклад створено" };
    } catch {
        return { success: false, message: "Помилка сервера" };
    }
}

export async function addScheduleStopAction(data: NewStopData) {
    if (!data.station_id || !data.arrival_time || !data.departure_time) {
        return { success: false, message: "Заповніть всі поля" };
    }

    try {
        await db.insert(scheduleStopsTable).values({
            schedule_id: data.schedule_id,
            station_id: parseInt(data.station_id),
            arrival_time: data.arrival_time,
            departure_time: data.departure_time
        });
        
        revalidatePath('/admin');
        return { success: true, message: "Зупинку додано" };
    } catch (e) {
        console.error(e);
        return { success: false, message: "Помилка при додаванні" };
    }
}

export async function deleteRouteAction(routeId: number) {
    try {
        await db.delete(routesTable).where(eq(routesTable.id, routeId));
        revalidatePath('/admin');
        return { success: true, message: "Маршрут видалено" };
    } catch {
        return { success: false, message: "Помилка видалення" };
    }
}

export async function deleteStationAction(stationId: number) {
    try {
        await db.delete(stationsTable).where(eq(stationsTable.id, stationId));
        revalidatePath('/admin');
        return { success: true, message: "Станцію видалено" };
    } catch {
        return { success: false, message: "Помилка видалення" };
    }
}

export async function deleteVehicleAction(vehicleId: number) {
    try {
        await db.delete(vehiclesTable).where(eq(vehiclesTable.id, vehicleId));
        revalidatePath('/admin');
        return { success: true, message: "Транспортний засіб видалено" };
    } catch {
        return { success: false, message: "Помилка видалення" };
    }
}

export async function deleteScheduleStopAction(stopId: number) {
    try {
        await db.delete(scheduleStopsTable).where(eq(scheduleStopsTable.id, stopId));
        revalidatePath('/admin');
        return { success: true, message: "Зупинку видалено" };
    } catch {
        return { success: false, message: "Помилка видалення" };
    }
}

export async function searchTicketsAction(data: { fromId: number, toId: number, date: string }) {
    const { fromId, toId, date } = data;
    
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    try {
        const potentialDepartures = await db.select({
            departure: departuresTable,
            schedule: schedulesTable,
            route: routesTable,
            vehicle: vehiclesTable
        })
        .from(departuresTable)
        .innerJoin(schedulesTable, eq(departuresTable.schedule_id, schedulesTable.id))
        .innerJoin(routesTable, eq(schedulesTable.route_id, routesTable.id))
        .innerJoin(vehiclesTable, eq(departuresTable.vehicle_id, vehiclesTable.id))
        .where(and(
            gte(departuresTable.departure_datetime, startDate),
            lte(departuresTable.departure_datetime, endDate)
        ));

        const results: SearchResult[] = [];

        for (const dep of potentialDepartures) {
            const stops = await db.select()
                .from(scheduleStopsTable)
                .where(eq(scheduleStopsTable.schedule_id, dep.schedule.id));

            const stopFrom = stops.find(s => s.station_id === fromId);
            const stopTo = stops.find(s => s.station_id === toId);

            if (stopFrom && stopTo && stopFrom.departure_time && stopTo.arrival_time) {
                if (stopFrom.departure_time < stopTo.arrival_time) {
                    
                    const calculatedPrice = basePrice + (stationGapPrice * Math.abs(stopFrom.id - stopTo.id)); // Приблизно, краще брати різницю індексів масиву

                    results.push({
                        departureId: dep.departure.id,
                        routeId: dep.route.id,
                        routeName: dep.route.name,
                        vehicleId: dep.vehicle.id,
                        vehicleName: dep.vehicle.name,
                        seats: dep.vehicle.seats,
                        depTime: stopFrom.departure_time,
                        arrTime: stopTo.arrival_time,
                        price: calculatedPrice
                    });
                }
            }
        }

        return { success: true, data: results };

    } catch (e) {
        console.error(e);
        return { success: false, message: "Помилка пошуку" };
    }
}