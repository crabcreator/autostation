import DepartureClient from '@/app/components/DepartureClient/DepartureClient';
import Header from '@/app/components/Header/Header';
import { db } from '@/src/db';
import { departuresTable, routesTable, scheduleStopsTable, schedulesTable, stationsTable, ticketsTable, vehiclesTable } from '@/src/db/schema';
import { and, count, eq } from 'drizzle-orm';
import { Metadata } from 'next';
import Link from 'next/link';
import React from 'react'

export async function generateMetadata({ params }: { params: Promise<{ depId: string }> }): Promise<Metadata> {
  const { depId } = await params;
  return {
    title: `Відправлення №${depId} - ticket.ua`,
    icons: {
      icon: '@/public/img/account-icon.svg'
    }
  };
}

const Departure = async ({ params }: { params: Promise<{ depId: string }> }) => {
  const { depId } = await params;
  const departureId = Number(depId);

  const data = await db.select({
      departure: departuresTable,
      schedule: schedulesTable,
      route: routesTable,
      vehicle: vehiclesTable
    })
    .from(departuresTable)
    .innerJoin(schedulesTable, eq(departuresTable.schedule_id, schedulesTable.id))
    .innerJoin(routesTable, eq(schedulesTable.route_id, routesTable.id))
    .innerJoin(vehiclesTable, eq(departuresTable.vehicle_id, vehiclesTable.id))
    .where(eq(departuresTable.id, departureId));

  if (!data.length) return <div className='flex flex-col items-center justify-center space-y-2 h-[90vh]'>
    <div className="text-center mt-10">Відправлення не знайдено</div>
    <Link href='/' className='border-b border-b-black font-medium hover:text-primary hover:border-b-primary transition duration-300'>На головну</Link>
  </div>;

  const { departure, route, schedule, vehicle } = data[0];

  const scheduleStops = await db.select().from(scheduleStopsTable)
    .where(eq(scheduleStopsTable.schedule_id, schedule.id))
    .leftJoin(stationsTable, eq(scheduleStopsTable.station_id, stationsTable.id))
    .orderBy(scheduleStopsTable.arrival_time);

  const departure_time = scheduleStops.length !== 0 ? scheduleStops[0].schedule_stops.departure_time : null;
  const arrival_time = scheduleStops.length !== 0 ? scheduleStops[scheduleStops.length - 1].schedule_stops.arrival_time : null

  const dateStr = departure.departure_datetime.toLocaleString('uk-UA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <>
      <Header />
      <div className='flex flex-col items-center my-5'>
        <DepartureClient
          depId={departure.id}
          dateStr={dateStr}
          routeId={route.id} 
          routeName={route.name}
          departureTime={departure_time}
          arrivalTime={arrival_time}
          scheduleStops={scheduleStops}
          vehicleId={vehicle.id}
        />
      </div>
    </>
  )
}

export default Departure