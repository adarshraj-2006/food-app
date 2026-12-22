import { useState, useEffect } from 'react';
import StatCard from '../../components/StatCard/StatCard';
import { useNavigate } from 'react-router-dom';
import { getStats } from '../../services/admin/admin';
import { toast } from 'react-toastify';

interface Stats {
    users: number;
    foods: number;
    orders: number;
    totalSales: number;
    salesByDay: { date: string; amount: number }[];
    topFoods: { name: string; quantity: number }[];
    recentOrders: { id: string; customer: string; date: string; amount: number; status: string }[];
}

const statusClass: Record<string, string> = {
    'Food Processing': 'processing',
    'Out for Delivery': 'pending',
    Delivered: 'delivered',
    Cancelled: 'cancelled',
};

const Dashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<Stats>({
        users: 0,
        foods: 0,
        orders: 0,
        totalSales: 0,
        salesByDay: [],
        topFoods: [],
        recentOrders: [],
    });
    const [loading, setLoading] = useState(true);

    const fetchStats = async () => {
        try {
            const response = await getStats();
            if (response.success) {
                setStats(response.data);
            } else {
                toast.error(response.message || "Failed to fetch stats");
            }
        } catch (error) {
            console.error("Error fetching stats:", error);
            toast.error("Error fetching dashboard stats");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '40px' }}>Loading statistics...</div>;
    }

    const maxSale = Math.max(1, ...stats.salesByDay.map((d) => d.amount));

    return (
        <div>
            <div className="dashboard-header">
                <div></div>
                <div className="period-selector" onClick={fetchStats} style={{ cursor: 'pointer' }}>
                    🔄 Refresh
                </div>
            </div>

            {/* Stats Grid - First Row */}
            <div className="stats-grid">
                <StatCard
                    icon="👥"
                    value={stats.users.toString()}
                    label="Total Users"
                    iconColor="primary"
                />
                <StatCard
                    icon="🍔"
                    value={stats.foods.toString()}
                    label="Total Food Items"
                    iconColor="secondary"
                />
                <StatCard
                    icon="📦"
                    value={stats.orders.toString()}
                    label="Paid Orders"
                    iconColor="info"
                />
                <StatCard
                    icon="💰"
                    value={`₹${stats.totalSales}`}
                    label="Total Sales"
                    iconColor="success"
                />
            </div>

            {/* Main Dashboard Content */}
            <div className="dashboard-content" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginTop: '24px' }}>
                {/* Left Side: Charts & Orders */}
                <div className="dashboard-left" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="chart-card">
                        <div className="chart-card-header">
                            <div className="chart-title-section">
                                <h3>Last 7 days</h3>
                                <h2>Sales</h2>
                            </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '200px' }}>
                            {stats.salesByDay.map((day) => (
                                <div key={day.date} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: '6px', fontSize: '11px' }}>
                                    <span>₹{day.amount}</span>
                                    <div style={{ width: '100%', height: `${(day.amount / maxSale) * 140}px`, background: 'var(--primary)', borderRadius: '6px' }}></div>
                                    <span>{day.date.slice(5)}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="table-card">
                        <div className="table-header">
                            <h2 className="table-title">Recent Orders</h2>
                            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/orders')}>View All</button>
                        </div>
                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Order ID</th>
                                        <th>Customer</th>
                                        <th>Date</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stats.recentOrders.length === 0 && (
                                        <tr><td colSpan={5}>No paid orders yet</td></tr>
                                    )}
                                    {stats.recentOrders.map((order) => (
                                        <tr key={order.id}>
                                            <td style={{ fontWeight: '600', color: 'var(--primary)' }}>#{order.id.slice(-6)}</td>
                                            <td>{order.customer}</td>
                                            <td style={{ fontSize: '12px', color: 'var(--gray-500)' }}>{new Date(order.date).toLocaleDateString('en-IN')}</td>
                                            <td style={{ fontWeight: '600' }}>₹{order.amount}</td>
                                            <td>
                                                <span className={`status-badge ${statusClass[order.status] || 'processing'}`}>{order.status}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Right Side: Popular Foods & Activity */}
                <div className="dashboard-right" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="chart-card">
                        <div className="chart-card-header">
                            <div className="chart-title-section">
                                <h3>Popular Foods</h3>
                                <h2>Top Sellers</h2>
                            </div>
                        </div>
                        <div className="popular-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {stats.topFoods.length === 0 && <span>No sales yet</span>}
                            {stats.topFoods.map((food) => (
                                <div key={food.name} style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ fontWeight: '600', fontSize: '14px' }}>{food.name}</span>
                                    <span style={{ fontWeight: '700', fontSize: '14px' }}>{food.quantity} sold</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
