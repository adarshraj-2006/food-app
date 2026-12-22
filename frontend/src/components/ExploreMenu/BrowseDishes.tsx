import { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";
import FoodItem from "../FoodItem/FoodItem";

const BrowseDishes = ({ category }: { category: string }) => {
  const { food_list } = useStore();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("new");
  const [limit, setLimit] = useState(8);
  useEffect(() => setLimit(8), [category, search, sort]);

  const items = (food_list || [])
    .filter((f: any) => (category === "all" || f.category === category) && f.name.toLowerCase().includes(search.toLowerCase()))
    // newer database ids sort higher
    .sort((a: any, b: any) => sort === "new" ? b._id.localeCompare(a._id) : sort === "low" ? a.price - b.price : b.price - a.price);

  return (
    <div className="dark:text-white">
      <div className="flex flex-wrap justify-between gap-3 mb-5">
        <h2 className="text-2xl font-black">{category === "all" ? "Browse new foods" : category}</h2>
        <div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dishes" className="border rounded-full px-4 py-2 bg-transparent" />
          <select aria-label="Sort dishes" value={sort} onChange={(e) => setSort(e.target.value)} className="border rounded-full px-4 py-2 bg-white dark:bg-neutral-900">
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.slice(0, limit).map((f: any) => (
          <FoodItem key={f._id} id={f._id} name={f.name} description={f.description} price={f.price} image={f.image} />
        ))}
      </div>
      {!items.length && <p className="text-neutral-500">No dishes match. Try another search or category.</p>}
      {items.length > limit && <button onClick={() => setLimit(limit + 8)} className="mx-auto mt-6 block rounded-full bg-orange-500 px-8 py-2 font-bold text-white">Show more</button>}
    </div>
  );
};

export default BrowseDishes;
