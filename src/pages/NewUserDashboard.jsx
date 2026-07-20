import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Menu, X, Home as HomeIcon, DollarSign, List, LogOut, User, Bell, Mail, Layers, CheckSquare, BarChart2, CalendarDays, TrendingUp } from 'lucide-react';
import UserHomePage from '../components/UserHomePage';

// --- MOCK AUTH AND CONTEXT SIMULATION ---
const MOCK_USER = {
  id: 'USER123',
  name: 'Megha Gorde',
  email: 'megha.gorde@mahametro.org',
  role: 'Employee',
  departmentId: 5,
  profilePicUrl: 'https://placehold.co/100x100/A78BFA/ffffff?text=MG',
};

// Simple Mock API Functions
const MOCK_DASHBOARD_DATA = {
  failureJEInbox: 0,
  indentToBeApproved: 15,
};

const MOCK_EXPENSE_LIST = [
  { id: 1, particulars: 'Travel Allowance', date: '2024-10-25', amount: 5200, status: 'Approved' },
  { id: 2, particulars: 'Software License', date: '2024-10-20', amount: 15000, status: 'Pending' },
  { id: 3, particulars: 'Office Supplies', date: '2024-10-18', amount: 1200, status: 'Rejected' },
  { id: 4, particulars: 'Client Lunch', date: '2024-10-15', amount: 3500, status: 'Approved' },
];

const MOCK_CATEGORIES = [
  { id: 1, name: 'Travel' },
  { id: 2, name: 'Software' },
  { id: 3, name: 'Office Supplies' },
  { id: 4, name: 'Meals' },
];

// --- 1. SMALLER COMPONENTS ---

/**
 * Global Header Component (Fixed to top)
 */
const Header = ({ onHamburgerClick, user, onLogout }) => {
  const [currentTime, setCurrentTime] = useState('');
  const [notificationCount, setNotificationCount] = useState(3); // Mock count

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true };
      setCurrentTime(now.toLocaleString('en-US', options));
    };
    updateTime();
    const intervalId = setInterval(updateTime, 1000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-[#002D62] text-white flex items-center justify-between transition-all duration-300 shadow-lg">
      <div className="flex items-center">
        {/* Hamburger Button - Only visible on small screens */}
        <button
          onClick={onHamburgerClick}
          className="p-4 text-white hover:bg-[#003C80] focus:outline-none transition-colors md:hidden"
          aria-label="Toggle Sidebar"
        >
          <Menu className="w-6 h-6" />
        </button>

        {/* Logo/Title Area */}
        <div className="flex items-center ml-4">
          <img src="https://placehold.co/32x32/FF6600/ffffff?text=MM" alt="Logo" className="h-8 w-8 mr-2" />
          <h1 className="text-xl font-bold text-white">O & M Dashboard</h1>
        </div>
      </div>

      <div className="flex items-center space-x-4 pr-4">
        {/* Date and Time */}
        <span className="text-sm font-light hidden sm:block">
          {currentTime}
        </span>

        {/* Notification Icon */}
        <div className="relative">
          <Bell className="w-6 h-6 cursor-pointer hover:text-gray-200" />
          {notificationCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
              {notificationCount}
            </span>
          )}
        </div>

        {/* Profile Avatar with Dropdown */}
        <div className="flex items-center space-x-3 group cursor-pointer relative">
          <img
            src={user.profilePicUrl}
            alt="Profile"
            className="h-10 w-10 rounded-full border-2 border-indigo-500 object-cover"
            onError={(e) => { e.target.onerror = null; e.target.src = "https://placehold.co/100x100/A78BFA/ffffff?text=U" }}
          />
          <span className="text-sm font-medium text-white hidden sm:block">
            {user.name.split(' ')[0]} {/* Display first name only */}
          </span>
          
          {/* Dropdown Menu */}
          <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-xl ring-1 ring-black ring-opacity-5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
            <div className="py-1">
              <div className="px-4 py-2 text-sm text-gray-700 border-b">{user.email}</div>
              <button
                onClick={onLogout}
                className="w-full text-left flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};


/**
 * Sidebar Component (Handles navigation)
 */
const Sidebar = ({ isOpen, user, onNavigate, onHamburgerClick }) => {
  const sidebarWidthClass = isOpen ? 'w-64' : 'w-[60px]'; // 60px for collapsed
  const transitionClass = 'transition-all duration-300 ease-in-out';
  const logoTextClass = isOpen ? 'opacity-100' : 'opacity-0 hidden';

  const navItems = [
    { name: 'Dashboard', page: 'Home', icon: HomeIcon },
    { name: 'Maintenance Log', page: 'MaintenanceLog', icon: Layers }, // Placeholder
    { name: 'Reports', page: 'Reports', icon: BarChart2 }, // Placeholder
    { name: 'Scheduled Plan', page: 'ScheduledPlan', icon: CalendarDays }, // Placeholder
    { name: 'Asset Management', page: 'AssetManagement', icon: TrendingUp }, // Placeholder
    { name: 'Expense Entry', page: 'ExpenseForm', icon: DollarSign },
    { name: 'Expense History', page: 'ExpenseList', icon: List },
    { name: 'Profile', page: 'Profile', icon: User },
  ];

  const NavLink = ({ item }) => (
    <button
      onClick={() => onNavigate(item.page)}
      className={`flex items-center p-3 my-1 mx-2 rounded-lg text-sm font-medium ${
        item.page === 'Home' ? 'bg-[#002D62] text-white' : 'text-gray-700 hover:bg-gray-200'
      } ${transitionClass} w-[calc(100%-1rem)]`}
    >
      <item.icon className={`flex-shrink-0 w-5 h-5 ${isOpen ? 'mr-3' : 'mx-auto'}`} />
      <span className={`${logoTextClass} whitespace-nowrap overflow-hidden`}>
        {item.name}
      </span>
    </button>
  );

  return (
    <>
      {/* Sidebar fixed container (Desktop) */}
      <nav
        className={`fixed inset-y-0 left-0 bg-white z-30 pt-16 shadow-lg border-r border-gray-100 ${sidebarWidthClass} ${transitionClass} hidden md:flex flex-col`}
      >
        {/* User Profile in Sidebar (when open) */}
        {isOpen && (
          <div className="flex items-center p-4 border-b border-gray-200 mb-2">
            <img
              src={user.profilePicUrl}
              alt="Profile"
              className="h-12 w-12 rounded-full border-2 border-indigo-300 object-cover"
            />
            <div className="ml-3">
              <p className="font-semibold text-gray-800">{user.name}</p>
              <p className="text-xs text-gray-500">{user.role}</p>
            </div>
          </div>
        )}

        <div className="flex-grow">
          {navItems.map((item) => (
            <NavLink key={item.page} item={item} />
          ))}
        </div>

        {/* Footer/Copyright in Sidebar (Visible only when open) */}
        {isOpen && (
          <div className={`p-4 text-center text-xs text-gray-500 border-t border-gray-200`}>
            &copy; Maha Metro {new Date().getFullYear()}
          </div>
        )}
      </nav>

      {/* Mobile Sidebar (Overlay) */}
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-50 md:hidden ${isOpen ? 'block' : 'hidden'}`}
        onClick={() => onHamburgerClick(false)} // Close on overlay click
      >
        <nav
          className={`h-full bg-white w-64 pt-16 shadow-2xl transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300`}
          onClick={(e) => e.stopPropagation()} // Prevent closing when clicking sidebar content
        >
          {/* Close button for mobile sidebar */}
          <button
            onClick={() => onHamburgerClick(false)}
            className="absolute top-4 right-4 text-gray-600 hover:text-gray-900 focus:outline-none"
            aria-label="Close Sidebar"
          >
            <X className="w-6 h-6" />
          </button>

          {/* User Profile in Mobile Sidebar */}
          <div className="flex items-center p-4 border-b border-gray-200 mb-2">
            <img
              src={user.profilePicUrl}
              alt="Profile"
              className="h-12 w-12 rounded-full border-2 border-indigo-300 object-cover"
            />
            <div className="ml-3">
              <p className="font-semibold text-gray-800">{user.name}</p>
              <p className="text-xs text-gray-500">{user.role}</p>
            </div>
          </div>

          {navItems.map((item) => (
            <NavLink key={item.page} item={item} />
          ))}
          <div className="p-4 text-center text-xs text-gray-500 border-t border-gray-200 mt-4">
             &copy; Maha Metro {new Date().getFullYear()}
          </div>
        </nav>
      </div>
    </>
  );
};


/**
 * Footer Component (Removed as per image, sidebar footer is enough)
 */
const Footer = () => null;

/**
 * Breadcrumb Component
 */
const Breadcrumbh = ({ pageTitle }) => {
  return (
    <nav className="text-sm font-medium text-gray-500">
      <ol className="list-none p-0 inline-flex items-center">
        <li className="flex items-center">
          <span className="text-indigo-600">Dashboard</span>
        </li>
        <li className="flex items-center ml-2 before:content-['>'] before:mx-2 before:text-gray-400">
          <span className="text-gray-900">{pageTitle}</span>
        </li>
      </ol>
    </nav>
  );
};

// --- 2. VIEW COMPONENTS ---

/**
 * Placeholder Chart Component (Mimics your image's charts)
 */
const PlaceholderChart = ({ title, legendLeft, legendRight, barColor1, barColor2, heightClass = "h-64" }) => {
  const categories = [
    'AUX SUPPLY ELEC EQUIP', 'BLANK', 'BOGIES', 'COMMUNICATION & CONTROL', 'DOOR & DOOR CONTROL',
    'ELECTRICAL & CONTROL', 'PNEUMATICS & CONTROL', 'HVAC SYSTEM', 'RADIO SYSTEM', 'TRAIN SET 01',
    'TRAIN SET 02', 'TRAIN SET 03', 'TRAIN SET 04', 'TRAIN SET 05', 'TRAIN SET 06', 'TRAIN SET 07',
    'TRAIN SET 08', 'TRAIN SET 09', 'TRAIN SET 10', 'TRAIN SET 11',
  ];
  const barHeights = categories.map(() => Math.floor(Math.random() * 100) + 10); // Random heights

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">{title}</h3>
      <div className="flex justify-end text-xs mb-2 space-x-4">
        <div className="flex items-center">
          <span className={`block w-3 h-3 ${barColor1} mr-2`}></span> {legendLeft}
        </div>
        <div className="flex items-center">
          <span className={`block w-3 h-3 ${barColor2} mr-2`}></span> {legendRight}
        </div>
      </div>
      <div className={`relative ${heightClass}`}>
        {/* Y-Axis */}
        <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between py-2 text-xs text-gray-500 text-right pr-2 w-8">
          <span>112</span>
          <span>94</span>
          <span>56</span>
          <span>28</span>
          <span>0</span>
        </div>
        <div className="absolute left-8 right-0 bottom-0 top-0 overflow-x-auto">
          <div className="flex items-end h-full pt-2 pr-2" style={{ width: `${categories.length * 50}px` }}> {/* Adjust width for scroll */}
            {categories.map((cat, index) => (
              <div key={index} className="flex flex-col items-center justify-end w-10 mx-1 flex-shrink-0 relative">
                <div
                  className={`relative w-4 rounded-t-sm ${barColor1}`}
                  style={{ height: `${barHeights[index]}%` }}
                >
                  {/* Small overlay bar to mimic the image's stacked bars */}
                  <div className={`absolute bottom-0 w-full rounded-t-sm ${barColor2}`} style={{ height: `${barHeights[index] / 3}%` }}></div>
                </div>
                <span className="text-[10px] text-gray-600 mt-1 transform rotate-45 origin-left whitespace-nowrap absolute bottom-[-30px]">
                  {cat.length > 10 ? cat.substring(0, 10) + '...' : cat}
                </span>
              </div>
            ))}
          </div>
        </div>
         <div className="absolute left-0 bottom-0 w-full h-px bg-gray-300"></div> {/* X-axis line */}
      </div>
      <div className="text-center text-xs text-gray-500 mt-10">
        System Categories & Train Sets
      </div>
    </div>
  );
};


/**
 * Dashboard / Home View (Re-designed to match the image)
 */
const Home = ({ onNavigate, user }) => {
  const data = MOCK_DASHBOARD_DATA;

  // Custom Card for the top section
  const StatsCard = ({ title, value, color, icon: Icon }) => (
    <div className={`flex flex-col items-center p-6 rounded-lg shadow-lg text-white`} style={{ backgroundColor: color }}>
      <div className="p-3 bg-white bg-opacity-20 rounded-full mb-3">
        <Icon className="w-8 h-8 text-white" />
      </div>
      <div className="text-4xl font-bold">{value}</div>
      <div className="text-lg mt-1">{title}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-medium text-gray-800">Welcome Ms.{user.name}</h1>

      {/* Top Cards Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatsCard
          title="Failure JE Inbox"
          value={data.failureJEInbox}
          color="#8A2BE2" // Purple color from image
          icon={Mail}
        />
        <StatsCard
          title="Indent to be Approved"
          value={data.indentToBeApproved}
          color="#FFA500" // Orange color from image
          icon={CheckSquare}
        />
      </div>

      {/* Chart Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PlaceholderChart
          title="Failure Maintenance Dashboard (Last 30 Days)"
          legendLeft="Pending Line-1"
          legendRight="Closed Line-1"
          barColor1="bg-yellow-500"
          barColor2="bg-green-500"
        />
        <PlaceholderChart
          title="Scheduled Maintenance Dashboard (Last 30 Days)"
          legendLeft="Completed"
          legendRight="On Going"
          barColor1="bg-green-500"
          barColor2="bg-orange-500"
        />
      </div>
    </div>
  );
};

/**
 * CommonTable / Expense List View (Simplified & Tailwind-styled)
 */
const ExpenseList = ({ title, data }) => {
    // Only display first few columns for simplicity
    const headers = [
        { key: 'id', label: 'ID' },
        { key: 'particulars', label: 'Particulars' },
        { key: 'date', label: 'Date' },
        { key: 'amount', label: 'Amount (₹)' },
        { key: 'status', label: 'Status' },
        { key: 'actions', label: 'Actions' },
    ];

    const getStatusClass = (status) => {
        switch (status) {
            case 'Approved':
                return 'bg-green-100 text-green-800';
            case 'Pending':
                return 'bg-yellow-100 text-yellow-800';
            case 'Rejected':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">{title}</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            {headers.map((header) => (
                                <th
                                    key={header.key}
                                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                                >
                                    {header.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {data.length === 0 ? (
                            <tr>
                                <td colSpan={headers.length} className="px-6 py-4 text-center text-sm text-gray-500">
                                    No data available.
                                </td>
                            </tr>
                        ) : (
                            data.map((item) => (
                                <tr key={item.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.id}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.particulars}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.date}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-800">
                                        ₹{item.amount.toLocaleString('en-IN')}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusClass(item.status)}`}>
                                            {item.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button className="text-indigo-600 hover:text-indigo-900 disabled:text-gray-400" disabled={item.status === 'Approved'}>
                                            View
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

/**
 * Expense Form View (Simplified & Tailwind-styled, removed MUI)
 */
const ExpenseForm = ({ onSubmitSuccess, onClose }) => {
  const [particulars, setParticulars] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    if (!particulars || !amount || !category) {
      setMessage({ type: 'error', text: 'Please fill in all required fields.' });
      setIsLoading(false);
      return;
    }

    // Mock API call simulation
    setTimeout(() => {
      console.log('Submitted Expense:', { particulars, amount, category, date, file: file?.name });
      setMessage({ type: 'success', text: 'Expense submitted successfully!' });
      setIsLoading(false);
      
      // Clear form
      setParticulars('');
      setAmount('');
      setCategory('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = null;

      // Navigate away after success
      if (onSubmitSuccess) onSubmitSuccess();

    }, 1000);
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const categories = MOCK_CATEGORIES;

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-indigo-700 mb-6">Submit New Expense</h2>
      
      {/* Alert Message */}
      {message && (
        <div className={`p-4 mb-4 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Particulars */}
        <div>
          <label htmlFor="particulars" className="block text-sm font-medium text-gray-700">
            Particulars *
          </label>
          <input
            type="text"
            id="particulars"
            value={particulars}
            onChange={(e) => setParticulars(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border"
            required
          />
        </div>

        {/* Category */}
        <div>
          <label htmlFor="category" className="block text-sm font-medium text-gray-700">
            Category *
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border bg-white"
            required
          >
            <option value="">Select Category</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
              Amount (₹) *
            </label>
            <input
              type="number"
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border"
              required
              min="1"
            />
          </div>
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700">
              Date *
            </label>
            <input
              type="date"
              id="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border"
              required
            />
          </div>
        </div>

        {/* Attachment */}
        <div className="space-y-2">
          <label htmlFor="attachment" className="block text-sm font-medium text-gray-700">
            Attachment (Max 5MB)
          </label>
          <input
            type="file"
            id="attachment"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
          />
          {file && (
            <div className="flex items-center space-x-2 text-sm text-indigo-600">
              {/* <AttachFileIcon className="w-4 h-4" /> */} {/* Placeholder for AttachFileIcon if you add it */}
              <span>{file.name}</span>
            </div>
          )}
        </div>

        {/* Submission Button */}
        <div className="pt-4 flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none disabled:opacity-50"
          >
            {isLoading ? 'Submitting...' : 'Submit Expense'}
          </button>
        </div>
      </form>
    </div>
  );
};


// --- 3. MAIN APP LAYOUT (NewUserDashboard) ---

const NewUserDashboard = () => {
  // Authentication State
  const [user, setUser] = useState(MOCK_USER);
  const [token, setToken] = useState('mock-jwt-token');
  const [isAuthReady, setIsAuthReady] = useState(true);

  // Layout State
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [page, setPage] = useState('Home');

  // Utility to handle navigation
  const handleNavigate = useCallback((newPage) => {
    setPage(newPage);
    if (window.innerWidth < 768) { // Close sidebar on mobile after navigation
      setIsSidebarOpen(false);
    }
  }, []);

  // Set the page title dynamically
  const pageTitleMap = {
    Home: 'O&M Dashboard',
    ExpenseForm: 'New Expense Entry',
    ExpenseList: 'Expense History',
    Profile: 'User Profile',
    MaintenanceLog: 'Maintenance Log',
    Reports: 'Reports',
    ScheduledPlan: 'Scheduled Plan',
    AssetManagement: 'Asset Management',
  };
  const pageTitle = pageTitleMap[page] || 'Dashboard';

  // Toggle function for hamburger menu
  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen(prev => !prev);
  }, []);

  // Calculate margin for main content based on sidebar state
  const mainContentMargin = isSidebarOpen ? 'md:ml-64' : 'md:ml-[60px]';

  // Auth/Loading Check
  if (!isAuthReady) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <div className="text-xl font-semibold text-gray-700">Loading Application...</div>
      </div>
    );
  }

  // Auth Handler (Simple mock logout)
  const handleLogout = () => {
    setUser(null);
    setToken(null);
    // In a real app, you would clear the token from storage and redirect.
    console.log("User logged out (simulated).");
  }

  // Render the current view based on 'page' state
  const renderContent = () => {
    switch (page) {
      case 'Home':
        return <Home onNavigate={handleNavigate} user={user} />;
      case 'ExpenseForm':
        return <ExpenseForm onSubmitSuccess={() => handleNavigate('ExpenseList')} onClose={() => handleNavigate('Home')} />;
      case 'ExpenseList':
        return <ExpenseList title="All Expense History" data={MOCK_EXPENSE_LIST.concat(MOCK_EXPENSE_LIST).map((e, i) => ({...e, id: i + 1}))} />;
      case 'Profile':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-bold text-indigo-700 mb-4">User Profile</h2>
            <p className="text-gray-700">Name: <span className="font-semibold">{user.name}</span></p>
            <p className="text-gray-700">Email: <span className="font-semibold">{user.email}</span></p>
            <p className="text-gray-700">Role: <span className="font-semibold">{user.role}</span></p>
          </div>
        );
      case 'MaintenanceLog':
      case 'Reports':
      case 'ScheduledPlan':
      case 'AssetManagement':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-bold text-indigo-700 mb-4">{pageTitle}</h2>
            <p className="text-gray-700">Content for {pageTitle} goes here...</p>
          </div>
        );
      default:
        return <div className="text-center text-red-500 p-8">Page Not Found.</div>;
    }
  };


  // Main Layout Render
  return (
    <div className="flex flex-col min-h-screen bg-gray-100 font-sans">
      
      {/* 1. Header (Fixed at the top) */}
      <Header onHamburgerClick={toggleSidebar} user={user} onLogout={handleLogout} />

      {/* 2. Sidebar (Fixed on the left) */}
      <Sidebar isOpen={isSidebarOpen} user={user} onNavigate={handleNavigate} onHamburgerClick={toggleSidebar} />

      {/* 3. Main Content Wrapper */}
      <main
        className={`flex flex-col flex-grow transition-all duration-300 ease-in-out pt-16 ${mainContentMargin} p-4 md:p-6`}
      >
        {/* Breadcrumb - Placed at the top of the main content area */}
        <div className="mb-6">
          <Breadcrumbh pageTitle={pageTitle} />
        </div>

        {/* Dynamic Content Area */}
        <div className="flex-grow">
          {renderContent()}
        </div>
        
        {/* 4. Footer (Moved to sidebar footer) */}
        {/* <Footer /> */}
      </main>
    </div>
  );
};
// 
export default NewUserDashboard;
