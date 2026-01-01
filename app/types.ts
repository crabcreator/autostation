export type Route = { id: number; name: string | null }
export type Schedule = { id: number; name: string | null; route_id: number | null }
export type Vehicle = { id: number; name: string | null; seats: number | null }
export type Station = { id: number; name: string | null; address: string | null }
export type Stop = { 
    id: number; 
    station_id: number; 
    schedule_id: number;
    arrival_time: string | null; 
    departure_time: string | null;
    station_name?: string | null;
}