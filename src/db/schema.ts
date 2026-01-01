import { int, mysqlTable, varchar, datetime, time, decimal, mysqlEnum, timestamp } from 'drizzle-orm/mysql-core'

export const departuresTable = mysqlTable('departures', {
    id: int().primaryKey().notNull().autoincrement(),
    departure_datetime: datetime().notNull(),
    schedule_id: int().notNull(),
    vehicle_id: int().notNull()
})

export const routesTable = mysqlTable('routes', {
    id: int().primaryKey().notNull().autoincrement(),
    name: varchar({ length: 45 })
})

export const stationsTable = mysqlTable('stations', {
    id: int().primaryKey().notNull().autoincrement(),
    name: varchar({ length: 50 }),
    address: varchar({ length: 50 })
})

export const ticketsTable = mysqlTable('tickets', {
    id: int().primaryKey().notNull().autoincrement(),
    departure_id: int().notNull(),
    vehicle_id: int().notNull(),
    seat: int().notNull(),
    route_id: int().notNull(),
    departure_date: datetime(),
    arrival_date: datetime(),
    cost: decimal({precision: 6, scale: 2}),
    passenger_departure_station_id: int().notNull(),
    passenger_arrival_station_id: int().notNull(),
    booking_status: mysqlEnum(['pending', 'confirmed', 'canceled']).default('pending'),
    locked_until: timestamp('locked_until')
})

export const vehiclesTable = mysqlTable('vehicles', {
    id: int().primaryKey().notNull().autoincrement(),
    name: varchar({ length: 50 }),
    seats: int()
})

export const schedulesTable = mysqlTable('schedules', {
    id: int().primaryKey().notNull().autoincrement(),
    name: varchar({ length: 45 }),
    route_id: int().notNull(),
})

export const scheduleStopsTable = mysqlTable('schedule_stops', {
    id: int().primaryKey().notNull().autoincrement(),
    schedule_id: int().notNull(),
    station_id: int().notNull(),
    arrival_time: time(),
    departure_time: time()
})