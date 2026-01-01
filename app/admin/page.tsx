import React from 'react'
import Header from '../components/Header/Header'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { departuresTable, routesTable, schedulesTable, scheduleStopsTable, stationsTable, vehiclesTable } from '@/src/db/schema'
import DeparturesTab from '../components/DeparturesTab/DeparturesTab'
import { desc, eq } from 'drizzle-orm'
import RoutesTab from '../components/RoutesTab/RoutesTab'
import StationsTab from '../components/StationsTab/StationsTab'
import SchedulesTab from '../components/SchedulesTab/SchedulesTab'
import { db } from '@/src/db'
import VehiclesTab from '../components/VehiclesTab/VehiclesTab'

const AdminPanel = async () => {

    const departuresQuery = db.select()
        .from(departuresTable)
        .innerJoin(schedulesTable, eq(departuresTable.schedule_id, schedulesTable.id))
        .innerJoin(routesTable, eq(schedulesTable.route_id, routesTable.id))
        .leftJoin(vehiclesTable, eq(departuresTable.vehicle_id, vehiclesTable.id))
        .orderBy(desc(departuresTable.departure_datetime));    

    const routesQuery = db.select().from(routesTable);
    const schedulesQuery = db.select().from(schedulesTable);
    const vehiclesQuery = db.select().from(vehiclesTable);
    const stationsQuery = db.select().from(stationsTable);

    const stopsQuery = db.select({
        id: scheduleStopsTable.id,
        schedule_id: scheduleStopsTable.schedule_id,
        station_id: scheduleStopsTable.station_id,
        arrival_time: scheduleStopsTable.arrival_time,
        departure_time: scheduleStopsTable.departure_time,
        station_name: stationsTable.name
    })
    .from(scheduleStopsTable)
    .leftJoin(stationsTable, eq(scheduleStopsTable.station_id, stationsTable.id));

    const [departures, routes, schedules, vehicles, stations, stops] = await Promise.all([
        departuresQuery,
        routesQuery,
        schedulesQuery,
        vehiclesQuery,
        stationsQuery,
        stopsQuery
    ]);

    const formattedDepartures = departures.map(row => ({
        ...row, 
        departures: {
            ...row.departures,
            departure_datetime_str: row.departures.departure_datetime.toLocaleString('uk-UA', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            })
        }
    }));

    return (
        <>
            <Header />
            <h2 className='text-xl font-medium text-center my-5'>Адмін-панель</h2>
            <div className='min-h-[calc(100vh-var(--spacing)*15)] bg-white flex flex-col items-start p-5'>

                <Tabs defaultValue='departures'>
                    <TabsList>
                        <TabsTrigger value='departures'>Відправлення</TabsTrigger>
                        <TabsTrigger value='routes'>Маршрути</TabsTrigger>
                        <TabsTrigger value='stations'>Станції</TabsTrigger>
                        <TabsTrigger value='vehicles'>Транспорт</TabsTrigger>
                        <TabsTrigger value='schedules'>Розклади</TabsTrigger>
                    </TabsList>
                    <DeparturesTab
                        departures={formattedDepartures} 
                        routes={routes}
                        schedules={schedules}
                        vehicles={vehicles}
                    />
                    <RoutesTab routes={routes} />
                    
                    <StationsTab stations={stations} />

                    <VehiclesTab vehicles={vehicles} />
                    
                    <SchedulesTab 
                        schedules={schedules} 
                        stations={stations} 
                        stops={stops} 
                        routes={routes} 
                    />
                </Tabs>
            </div>
        </>
    )
}

export default AdminPanel