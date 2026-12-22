import React, { useRef } from 'react';
import FoodItem from '../FoodItem/FoodItem';
import { ChevronLeft, ChevronRight } from 'lucide-react';



interface FoodItemType {
    _id: string;
    name: string;
    image: string;
    price: number;
    description: string;
    category: string;
}

interface FoodSectionProps {
    title: string;
    items: FoodItemType[];
}

const FoodSection: React.FC<FoodSectionProps> = ({ title, items }) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: 'left' | 'right') => {
        if (scrollRef.current) {
            const { scrollLeft, clientWidth } = scrollRef.current;
            const scrollTo = direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth;
            scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
        }
    };

    return (
        <div className="py-8 relative" id={`food-section-${title.replace(/\s+/g, '-').toLowerCase()}`}>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-black text-neutral-900 dark:text-white">{title}</h2>
                <div className="flex gap-2">
                    <button
                        onClick={() => scroll('left')}
                        className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all shadow-sm group/btn"
                    >
                        <ChevronLeft size={20} className="text-neutral-600 dark:text-neutral-400 group-hover/btn:text-red-500" />
                    </button>
                    <button
                        onClick={() => scroll('right')}
                        className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all shadow-sm group/btn"
                    >
                        <ChevronRight size={20} className="text-neutral-600 dark:text-neutral-400 group-hover/btn:text-red-500" />
                    </button>
                </div>
            </div>

            <div
                ref={scrollRef}
                className="horizontal-scroll hide-scrollbar"
            >
                {items.map((item, index) => {
                    return (
                        <div key={index} className="w-[280px] md:w-[320px]">
                            <FoodItem
                                id={item._id}
                                name={item.name}
                                description={item.description}
                                price={item.price}
                                image={item.image}
                                restaurantName="Tasty Bites"
                            />
                        </div>
                    );
                })}
            </div>
            <hr className="my-10 border-neutral-200 dark:border-neutral-800" />
        </div>
    );
};


export default FoodSection;
