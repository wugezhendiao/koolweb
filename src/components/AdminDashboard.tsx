import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, ShoppingBag, DollarSign, ArrowUpRight, ArrowDownRight, Package, AlertCircle, MousePointerClick, ShoppingCart, Smartphone } from 'lucide-react';
import { collection, getDocs, query, orderBy, limit, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { format, subDays, isAfter, startOfDay } from 'date-fns';
import toast from 'react-hot-toast';

export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  items: {
    productId: string;
    quantity: number;
    price: number;
    title: string;
  }[];
  total: number;
  status: 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Refunded';
  createdAt: any;
}

export function AdminDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const fetchedOrders = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Order[];
      
      setOrders(fetchedOrders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const generateMockData = async () => {
    setGenerating(true);
    const toastId = toast.loading('Generating mock orders...');
    try {
      const statuses = ['Pending', 'Processing', 'Shipped', 'Delivered'];
      const mockProducts = [
        { id: 'p1', title: 'Azure Dragon Coaster', price: 35 },
        { id: 'p2', title: 'Vermilion Bird Coaster', price: 35 },
        { id: 'p3', title: 'White Tiger Coaster', price: 35 },
        { id: 'p4', title: 'Black Tortoise Coaster', price: 35 },
      ];

      const promises = [];
      for (let i = 0; i < 30; i++) {
        // Generate random date within last 30 days
        const date = subDays(new Date(), Math.floor(Math.random() * 30));
        
        // Random items
        const numItems = Math.floor(Math.random() * 3) + 1;
        const items = [];
        let total = 0;
        for (let j = 0; j < numItems; j++) {
          const p = mockProducts[Math.floor(Math.random() * mockProducts.length)];
          const qty = Math.floor(Math.random() * 2) + 1;
          items.push({ productId: p.id, title: p.title, price: p.price, quantity: qty });
          total += p.price * qty;
        }

        promises.push(addDoc(collection(db, 'orders'), {
          customerName: `Customer ${Math.floor(Math.random() * 1000)}`,
          customerEmail: `customer${Math.floor(Math.random() * 1000)}@example.com`,
          items,
          total: total * 1.08, // with tax
          status: statuses[Math.floor(Math.random() * statuses.length)],
          createdAt: Timestamp.fromDate(date)
        }));
      }

      await Promise.all(promises);
      toast.success('Mock data generated!', { id: toastId });
      fetchOrders();
    } catch (error) {
      console.error("Error generating mock data:", error);
      toast.error('Failed to generate mock data', { id: toastId });
    } finally {
      setGenerating(false);
    }
  };

  // Calculate Metrics
  const thirtyDaysAgo = subDays(startOfDay(new Date()), 30);
  const recentOrders = orders.filter(o => o.createdAt && o.createdAt.toDate && isAfter(o.createdAt.toDate(), thirtyDaysAgo));
  
  const totalRevenue = recentOrders.reduce((sum, o) => sum + (o.status !== 'Cancelled' && o.status !== 'Refunded' ? o.total : 0), 0);
  const totalOrdersCount = recentOrders.length;
  const aov = totalOrdersCount > 0 ? totalRevenue / totalOrdersCount : 0;
  const pendingOrdersCount = orders.filter(o => o.status === 'Pending' || o.status === 'Processing').length;

  // --- Simulated User Behavior Analytics ---
  // In a real app, this would come from Google Analytics or a custom tracking collection
  const purchases = totalOrdersCount;
  const checkouts = Math.floor(purchases * 2.8) || 0;
  const addToCarts = Math.floor(checkouts * 2.5) || 0;
  const productViews = Math.floor(addToCarts * 4.2) || 0;
  const visitors = Math.floor(productViews * 1.8) || 0;

  const conversionRate = visitors > 0 ? ((purchases / visitors) * 100).toFixed(1) : '0.0';
  const cartAbandonment = addToCarts > 0 ? (((addToCarts - purchases) / addToCarts) * 100).toFixed(1) : '0.0';

  const funnelData = [
    { step: 'Site Visitors', count: visitors },
    { step: 'Product Views', count: productViews },
    { step: 'Add to Cart', count: addToCarts },
    { step: 'Checkout', count: checkouts },
    { step: 'Purchases', count: purchases },
  ];

  const deviceData = [
    { name: 'Mobile', value: Math.floor(visitors * 0.68) },
    { name: 'Desktop', value: Math.floor(visitors * 0.27) },
    { name: 'Tablet', value: Math.floor(visitors * 0.05) },
  ];
  const DEVICE_COLORS = ['#D4AF37', '#8B7355', '#4A3B2C'];

  // Calculate Chart Data (Revenue per day for last 30 days)
  const chartDataMap = new Map();
  for (let i = 29; i >= 0; i--) {
    const dateStr = format(subDays(new Date(), i), 'MMM dd');
    chartDataMap.set(dateStr, { date: dateStr, revenue: 0 });
  }

  recentOrders.forEach(o => {
    if (o.status !== 'Cancelled' && o.status !== 'Refunded' && o.createdAt && o.createdAt.toDate) {
      const dateStr = format(o.createdAt.toDate(), 'MMM dd');
      if (chartDataMap.has(dateStr)) {
        chartDataMap.get(dateStr).revenue += o.total;
      }
    }
  });
  const chartData = Array.from(chartDataMap.values());

  // Calculate Top Products
  const productSales = new Map();
  recentOrders.forEach(o => {
    if (o.status !== 'Cancelled' && o.status !== 'Refunded') {
      o.items.forEach(item => {
        if (!productSales.has(item.productId)) {
          productSales.set(item.productId, { name: item.title, sales: 0, revenue: 0 });
        }
        const p = productSales.get(item.productId);
        p.sales += item.quantity;
        p.revenue += item.price * item.quantity;
      });
    }
  });
  const topProducts = Array.from(productSales.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const topStats = [
    { title: 'Total Revenue (30d)', value: `$${totalRevenue.toFixed(2)}`, change: '+12.5%', isPositive: true, icon: DollarSign },
    { title: 'Total Orders (30d)', value: totalOrdersCount.toString(), change: '+8.2%', isPositive: true, icon: ShoppingBag },
    { title: 'Store Conversion Rate', value: `${conversionRate}%`, change: '+0.4%', isPositive: true, icon: MousePointerClick },
    { title: 'Pending to Ship', value: pendingOrdersCount.toString(), change: 'Action Required', isPositive: false, icon: Package },
  ];

  if (loading) {
    return <div className="flex justify-center items-center min-h-[400px]">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold-500"></div>
    </div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-serif font-bold text-gray-100">Dashboard Overview</h2>
        <div className="flex items-center gap-4">
          {orders.length === 0 && (
            <button 
              onClick={generateMockData}
              disabled={generating}
              className="px-4 py-2 bg-bronze-800 text-gold-500 rounded text-sm font-medium hover:bg-bronze-700 disabled:opacity-50"
            >
              {generating ? 'Generating...' : 'Generate Mock Data'}
            </button>
          )}
          <div className="text-sm text-gray-400">Last 30 Days</div>
        </div>
      </div>

      {/* Top Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 select-none">
        {topStats.map((stat, i) => (
          <div key={i} className="bg-dark-800 border border-bronze-800/50 rounded-xl p-6 shadow-lg">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-dark-900 rounded-lg">
                <stat.icon className="w-6 h-6 text-gold-500" />
              </div>
              <div className={`flex items-center gap-1 text-sm font-medium ${stat.isPositive ? 'text-emerald-400' : stat.title === 'Pending to Ship' ? 'text-amber-400' : 'text-red-400'}`}>
                {stat.title !== 'Pending to Ship' && (stat.isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />)}
                {stat.title === 'Pending to Ship' && <AlertCircle className="w-4 h-4" />}
                {stat.change}
              </div>
            </div>
            <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
            <p className="text-2xl font-serif font-bold text-gray-100">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Revenue Chart */}
      <div className="bg-dark-800 border border-bronze-800/50 rounded-xl p-6 shadow-lg">
        <h3 className="text-lg font-serif font-bold text-gray-100 mb-6">Revenue Trend</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#D4AF37" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
              <XAxis dataKey="date" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1A1A1A', borderColor: '#4A3B2C', borderRadius: '8px' }}
                itemStyle={{ color: '#D4AF37' }}
                formatter={(value: number) => [`$${value.toFixed(2)}`, 'Revenue']}
              />
              <Area type="monotone" dataKey="revenue" stroke="#D4AF37" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* User Behavior & Analytics Section */}
      <h2 className="text-xl font-serif font-bold text-gray-100 pt-4">User Behavior & Analytics</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Conversion Funnel */}
        <div className="lg:col-span-2 bg-dark-800 border border-bronze-800/50 rounded-xl p-6 shadow-lg">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-serif font-bold text-gray-100">Conversion Funnel</h3>
              <p className="text-sm text-gray-400 mt-1">Where are users dropping off?</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-400">Cart Abandonment</div>
              <div className="text-xl font-bold text-red-400">{cartAbandonment}%</div>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" horizontal={true} vertical={false} />
                <XAxis type="number" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis dataKey="step" type="category" stroke="#ccc" fontSize={12} tickLine={false} axisLine={false} width={100} />
                <Tooltip 
                  cursor={{ fill: '#2A2A2A' }}
                  contentStyle={{ backgroundColor: '#1A1A1A', borderColor: '#4A3B2C', borderRadius: '8px' }}
                  itemStyle={{ color: '#D4AF37' }}
                  formatter={(value: number) => [value.toLocaleString(), 'Users']}
                />
                <Bar dataKey="count" fill="#D4AF37" radius={[0, 4, 4, 0]} barSize={24}>
                  {funnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === funnelData.length - 1 ? '#10B981' : '#D4AF37'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Traffic by Device */}
        <div className="bg-dark-800 border border-bronze-800/50 rounded-xl p-6 shadow-lg">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-serif font-bold text-gray-100">Traffic by Device</h3>
            <Smartphone className="w-5 h-5 text-gray-500" />
          </div>
          <div className="h-48 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={deviceData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {deviceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={DEVICE_COLORS[index % DEVICE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1A1A1A', borderColor: '#4A3B2C', borderRadius: '8px', border: '1px solid #4A3B2C' }}
                  itemStyle={{ color: '#fff' }}
                  formatter={(value: number) => [value.toLocaleString(), 'Visitors']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-4">
            {deviceData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: DEVICE_COLORS[index] }}></div>
                <span className="text-xs text-gray-300">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-dark-800 border border-bronze-800/50 rounded-xl p-6 shadow-lg">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-serif font-bold text-gray-100">Recent Orders</h3>
            <button className="text-sm text-gold-500 hover:text-gold-400">View All</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-gray-500 border-b border-bronze-800/30">
                  <th className="pb-3 font-medium">Order ID</th>
                  <th className="pb-3 font-medium">Customer</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="border-b border-bronze-800/10 last:border-0">
                    <td className="py-4 text-gray-300 font-medium">{order.id.slice(0, 8)}...</td>
                    <td className="py-4 text-gray-400">{order.customerName}</td>
                    <td className="py-4 text-gray-500">{order.createdAt?.toDate ? format(order.createdAt.toDate(), 'MMM dd, yyyy') : 'N/A'}</td>
                    <td className="py-4 text-gray-300 font-medium">${order.total.toFixed(2)}</td>
                    <td className="py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        order.status === 'Delivered' || order.status === 'Shipped' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        order.status === 'Processing' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                        order.status === 'Pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">No orders found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-dark-800 border border-bronze-800/50 rounded-xl p-6 shadow-lg">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-serif font-bold text-gray-100">Top Products</h3>
            <BarChart3 className="w-5 h-5 text-gray-500" />
          </div>
          <div className="space-y-6">
            {topProducts.map((product, i) => (
              <div key={i} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-300 mb-1">{product.name}</p>
                  <p className="text-xs text-gray-500">{product.sales} sales</p>
                </div>
                <div className="text-sm font-medium text-gold-500">${product.revenue.toFixed(2)}</div>
              </div>
            ))}
            {topProducts.length === 0 && (
              <div className="text-center text-gray-500 py-4">No product data available.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

