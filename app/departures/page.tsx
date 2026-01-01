import Header from '../components/Header/Header'
import { departuresTable, routesTable, schedulesTable, vehiclesTable } from '@/src/db/schema'
import { desc, eq } from 'drizzle-orm'
import Departures from '../components/Departures/Departures';
import { db } from '@/src/db';


const DeparturesPage = async () => {

    const departures = await db.select()
        .from(departuresTable)
        .innerJoin(schedulesTable, eq(departuresTable.schedule_id, schedulesTable.id))
        .innerJoin(routesTable, eq(schedulesTable.route_id, routesTable.id))
        .leftJoin(vehiclesTable, eq(departuresTable.vehicle_id, vehiclesTable.id))
        .orderBy(desc(departuresTable.departure_datetime)); 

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
            <Departures departures={formattedDepartures} />
        </>
    )
}

export default DeparturesPage