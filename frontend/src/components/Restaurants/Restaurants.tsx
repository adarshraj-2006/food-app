import { useEffect, useState } from "react";
import axios from "axios";
import { useStore } from "../../context/StoreContext";
import FoodSection from "../FoodSection/FoodSection";
import Skeleton from "../Skeleton/Skeleton";

const sorts: Record<string, (a: any, b: any) => number> = {
  "Most dishes": (a, b) => b.dishes - a.dishes,
  "Best offers": (a, b) => b.offer - a.offer,
  "Lowest price": (a, b) => (a.minPrice ?? Infinity) - (b.minPrice ?? Infinity),
};

const Restaurants = () => {
  const { url, food_list } = useStore();
  const [list, setList] = useState<any[] | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("Most dishes");
  const [selected, setSelected] = useState<any>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    axios.get(`${url}/api/restaurants`).then((r) => setList(r.data.data)).catch(() => setFailed(true));
  }, [url]);

  if (failed) return <p className="py-6 text-neutral-500">Restaurants could not load. Refresh to try again.</p>;

  const q = search.toLowerCase();
  const shown = list?.filter((r) => `${r.name} ${r.categories?.join(" ")}`.toLowerCase().includes(q)).sort(sorts[sort]);

  return (
    <div className="py-6 dark:text-white">
      <div className="flex flex-wrap justify-between gap-3 mb-4">
        <h2 className="text-2xl font-black">Restaurants near you</h2>
        <div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Restaurant or cuisine" className="border rounded-full px-4 py-2 bg-transparent" />
          <select aria-label="Sort restaurants" value={sort} onChange={(e) => setSort(e.target.value)} className="border rounded-full px-4 py-2 bg-white dark:bg-neutral-900">
            {Object.keys(sorts).map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {!list && [1, 2, 3, 4].map((i) => <Skeleton key={i} height={240} variant="rounded" />)}
        {shown?.map((r) => (
          <button key={r.id} aria-pressed={selected?.id === r.id} onClick={() => setSelected(r)} className={`text-left overflow-hidden rounded-2xl border-2 bg-white dark:bg-neutral-900 shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${selected?.id === r.id ? "border-orange-500" : "border-transparent"}`}>
            <div className="relative h-32 bg-orange-100 dark:bg-neutral-800">
              {r.cover && <img src={r.cover.startsWith("http") ? r.cover : `${url}/images/${r.cover}`} alt="" loading="lazy" className="h-full w-full object-cover" />}
              {r.offer > 0 && <span className="absolute bottom-2 left-2 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">Up to {r.offer}% off</span>}
            </div>
            <div className="p-4">
              <h3 className="font-bold text-lg">{r.name}</h3>
              <p className="text-neutral-500 text-sm line-clamp-1">{r.categories?.join(" · ") || r.about || r.address}</p>
              <p className="text-orange-500 text-sm mt-2">{r.dishes} dishes{r.minPrice != null && ` · from ₹${Math.round(r.minPrice)}`}</p>
            </div>
          </button>
        ))}
      </div>
      {shown && !shown.length && <p className="text-neutral-500">No restaurants found.</p>}
      {selected && <FoodSection title={`Menu of ${selected.name}`} items={food_list.filter((f: any) => f.sellerId === selected.id)} />}
    </div>
  );
};

export default Restaurants;
