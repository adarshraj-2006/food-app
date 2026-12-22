import { useEffect, useState } from "react";
import axios from "axios";
import { useStore } from "../../context/StoreContext";
import FoodSection from "../FoodSection/FoodSection";
import Skeleton from "../Skeleton/Skeleton";

const Restaurants = () => {
  const { url, food_list } = useStore();
  const [list, setList] = useState<any[] | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    axios.get(`${url}/api/restaurants`).then((r) => setList(r.data.data)).catch(() => setFailed(true));
  }, [url]);

  if (failed) return <p className="py-6 text-neutral-500">Restaurants could not load. Refresh to try again.</p>;

  return (
    <div className="py-6 dark:text-white">
      <div className="flex flex-wrap justify-between gap-3 mb-4">
        <h2 className="text-2xl font-black">Restaurants near you</h2>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search restaurants" className="border rounded-full px-4 py-2 bg-transparent" />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {!list && [1, 2, 3, 4].map((i) => <Skeleton key={i} height={130} variant="rounded" />)}
        {list?.filter((r) => r.name?.toLowerCase().includes(search.toLowerCase())).map((r) => (
          <button key={r.id} onClick={() => setSelected(r)} className={`text-left rounded-2xl p-5 border-2 bg-white dark:bg-neutral-900 ${selected?.id === r.id ? "border-orange-500" : "border-transparent shadow-sm"}`}>
            <h3 className="font-bold text-lg">{r.name}</h3>
            <p className="text-neutral-500 text-sm line-clamp-2">{r.about || r.address}</p>
            <p className="text-orange-500 text-sm mt-2">{r.dishes} dishes</p>
          </button>
        ))}
      </div>
      {list && !list.length && <p className="text-neutral-500">No restaurants are open yet.</p>}
      {selected && <FoodSection title={`Menu of ${selected.name}`} items={food_list.filter((f: any) => f.sellerId === selected.id)} />}
    </div>
  );
};

export default Restaurants;
