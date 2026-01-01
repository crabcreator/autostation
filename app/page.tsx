import Header from "./components/Header/Header";
import RouteSelect from "./components/RouteSelect/RouteSelect";
import { db } from "@/src/db";
import { stationsTable } from "@/src/db/schema";

export default async function Home() {
  const stations = await db.select().from(stationsTable);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto mt-10">
        <h1 className='text-3xl text-center font-bold text-gray-800 mb-8'>
            Квитки на автобус по Україні
        </h1>
        <RouteSelect stations={stations} />
      </div>
    </div>
  );
}