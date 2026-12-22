import { useEffect, useState } from "react";
import axios from "axios";
import { useStore } from "../../context/StoreContext";

const Announcement = () => {
  const { url } = useStore();
  const [popup, setPopup] = useState<any>(null);

  useEffect(() => {
    axios.get(`${url}/api/popup`).then((r) => {
      const p = r.data.data;
      if (p?.active && sessionStorage.getItem("seenPopup") !== p.updatedAt) setPopup(p);
    }).catch(() => {});
  }, [url]);

  if (!popup) return null;
  const close = () => { sessionStorage.setItem("seenPopup", popup.updatedAt); setPopup(null); };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4">
      <div className="max-w-sm w-full rounded-3xl p-8 text-center text-white bg-gradient-to-br from-orange-500 to-red-600">
        <h2 className="text-3xl font-black mb-2">{popup.title}</h2>
        <p className="mb-6">{popup.message}</p>
        <button autoFocus onClick={close} className="bg-white text-red-600 font-bold rounded-full px-8 py-2">Close</button>
      </div>
    </div>
  );
};

export default Announcement;
