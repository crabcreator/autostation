'use client'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { departuresTable, routesTable, schedulesTable, vehiclesTable } from '@/src/db/schema'
import { InferSelectModel } from 'drizzle-orm'
import { useRouter } from 'next/navigation';

type Departure = InferSelectModel<typeof departuresTable>;
type Route = InferSelectModel<typeof routesTable>;
type Schedule = InferSelectModel<typeof schedulesTable>;
type Vehicle = InferSelectModel<typeof vehiclesTable>;

export type DepartureWithRoute = {
  departures: Departure & {
    departure_datetime_str: string;
  };
  schedules: Schedule;
  routes: Route;
  vehicles: Vehicle | null;
}

type DepsTableProps = {
  departures: DepartureWithRoute[];
  search: string;
  date: Date | undefined;
}

const DepsTable = ({ departures, search, date }: DepsTableProps) => {
  const router = useRouter();

  const handleRowClick = (departureId: number) => {
    router.push(`/departures/${departureId}`) 
  }

  const filteredDepartures = departures.filter((dep) => {
    const query = search.toLowerCase();

    const routeName = dep.routes?.name?.toLowerCase() || '';
    const scheduleName = dep.schedules?.name?.toLowerCase() || '';
    const dateStr = dep.departures.departure_datetime_str.toLowerCase();
    
    const routeId = dep.routes?.id?.toString() || ''; 

    const matchesSearch = (
      routeName.includes(query) ||
      scheduleName.includes(query) ||
      dateStr.includes(query) ||
      routeId.includes(query)
    );

    let matchesDate = true;

    if (date) {
      const rowDate = new Date(dep.departures.departure_datetime);
      matchesDate = rowDate.toDateString() === date.toDateString();
    }

    return matchesSearch && matchesDate;
  });

  return (
    <div className="border rounded-md">
        <Table>
          <TableHeader>
              <TableRow className='hover:bg-white'>
                <TableHead>Дата відправлення</TableHead>
                <TableHead>Маршрут (№, Назва)</TableHead>
                <TableHead>Назва розкладу</TableHead>
                <TableHead>Автобус</TableHead>
              </TableRow>
          </TableHeader>
          <TableBody>
              {filteredDepartures.length > 0 ? (
                  filteredDepartures.map(dep => (
                  <TableRow 
                      className='cursor-pointer transition-colors hover:text-primary'
                      key={dep.departures.id}
                      onClick={() => handleRowClick(dep.departures.id)}
                  >
                      <TableCell className="font-medium">{dep.departures.departure_datetime_str}</TableCell>
                      <TableCell>{dep.routes?.id} — {dep.routes?.name}</TableCell>
                      <TableCell>{dep.schedules?.name}</TableCell>
                      <TableCell>
                          {dep.vehicles 
                              ? `${dep.vehicles.name} (${dep.vehicles.seats} місць)` 
                              : <span className="text-muted-foreground italic">Не призначено</span>
                          }
                      </TableCell>
                  </TableRow>
                  ))
              ) : (
                  <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          Відправлень не знайдено
                      </TableCell>
                  </TableRow>
              )}
          </TableBody>
        </Table>
    </div>
  )
}

export default DepsTable