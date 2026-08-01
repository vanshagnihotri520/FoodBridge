import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import Button from '../components/Button';
import axios from 'axios';
import { CheckCircle2, AlertCircle, ShoppingBag, Clock, Heart, Users, ShieldAlert, Award } from 'lucide-react';

export const Dashboard = () => {
  const { user, elderlyMode, speak } = useContext(AppContext);
  const navigate = useNavigate();

  const [donations, setDonations] = useState([]);
  const [adminReports, setAdminReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  // Auto redirect if not logged in
  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  // Voice greeting based on roles
  useEffect(() => {
    if (user && elderlyMode) {
      speak(
        `Welcome to your dashboard, ${user.name}. You are logged in as a ${user.role}. Below you can see a list of donations and update their progress.`
      );
    }
  }, [user, elderlyMode]);

  // Fetch dashboard data
  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (user.role === 'donor') {
        // Get this donor's history
        const res = await axios.get(`/api/donations?donor_id=${user.id}`);
        setDonations(res.data.data ?? res.data);
      } else if (user.role === 'ngo') {
        // Fetch pending + NGO-owned donations, then deduplicate by ID
        const [pendingRes, activeRes] = await Promise.all([
          axios.get('/api/donations?status=Pending'),
          axios.get(`/api/donations?ngo_id=${user.ngoId}`)
        ]);
        const pending = pendingRes.data.data ?? pendingRes.data;
        const active  = activeRes.data.data  ?? activeRes.data;
        // Merge and deduplicate: active (accepted by this NGO) takes priority
        const seen = new Map();
        [...active, ...pending].forEach((d) => {
          if (!seen.has(d.id)) seen.set(d.id, d);
        });
        setDonations([...seen.values()]);
      } else if (user.role === 'admin') {
        // Get all donations for reports + admin summaries
        const [donRes, reportRes] = await Promise.all([
          axios.get('/api/donations'),
          axios.get('/api/admin/reports')
        ]);
        setDonations(donRes.data.data ?? donRes.data);
        setAdminReports(reportRes.data);
      }
      setLoading(false);
    } catch (err) {
      console.error('Fetch error:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Handle accepting a pending donation (NGO action)
  const handleAcceptDonation = async (donationId) => {
    if (!user.ngoId) {
      alert('NGO Profile not initialized correctly.');
      return;
    }
    setActionLoading(donationId);
    try {
      await axios.patch(`/api/donations/${donationId}`, {
        status: 'Accepted',
        ngo_id: user.ngoId
      });
      if (elderlyMode) speak('Donation accepted successfully! You are now scheduled to pick it up.');
      fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  // Handle completing a pickup (NGO/Donor action)
  const handleCompleteDonation = async (donationId) => {
    setActionLoading(donationId);
    try {
      await axios.patch(`/api/donations/${donationId}`, {
        status: 'Completed'
      });
      if (elderlyMode) speak('Donation marked as completed. Thank you for your service!');
      fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  // Helper to get status badge classes
  const getStatusBadge = (status) => {
    if (elderlyMode) {
      switch (status) {
        case 'Pending': return 'bg-yellow-300 text-black border-2 border-black font-black text-xl px-4 py-2';
        case 'Accepted': return 'bg-white text-black border-2 border-black font-black text-xl px-4 py-2';
        case 'Completed': return 'bg-green-700 text-white border-2 border-white font-black text-xl px-4 py-2';
        default: return 'bg-black text-yellow-300';
      }
    } else {
      switch (status) {
        case 'Pending': return 'bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-semibold';
        case 'Accepted': return 'bg-blue-50 text-blue-800 border border-blue-200 text-xs px-2.5 py-1 rounded-full font-semibold';
        case 'Completed': return 'bg-green-50 text-green-800 border border-green-200 text-xs px-2.5 py-1 rounded-full font-semibold';
        default: return 'bg-gray-100 text-gray-800 text-xs px-2.5 py-1 rounded-full';
      }
    }
  };

  if (!user) return null;

  return (
    <div className={`py-12 min-h-screen transition-colors duration-200 ${elderlyMode ? 'bg-black text-yellow-300' : 'bg-gray-50'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Banner */}
        <div className={`p-8 border-2 rounded-2xl mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 ${
          elderlyMode ? 'bg-zinc-950 border-yellow-300' : 'bg-white border-gray-100 shadow-sm'
        }`}>
          <div>
            <span className={`px-3 py-1 rounded-full font-bold text-xs ${
              elderlyMode ? 'bg-yellow-300 text-black text-lg' : 'bg-green-100 text-green-800'
            }`}>
              Role: {user.role.toUpperCase()}
            </span>
            <h1 className={`font-extrabold mt-2 ${elderlyMode ? 'text-5xl font-black' : 'text-3xl text-gray-900'}`}>
              Hello, {user.name} 👋
            </h1>
            <p className={`mt-1 ${elderlyMode ? 'text-2xl text-yellow-100' : 'text-sm text-gray-500'}`}>
              Manage your food listings, pickup tasks, and community impact record here.
            </p>
          </div>
          
          <Button
            onClick={() => navigate('/donate')}
            variant="primary"
            speakText="Open the donation form to log new food."
          >
            Create New Donation +
          </Button>
        </div>

        {/* ADMIN OVERVIEW PANELS */}
        {user.role === 'admin' && adminReports && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className={`p-6 border-2 rounded-2xl text-center ${elderlyMode ? 'bg-zinc-950 border-yellow-300' : 'bg-white border-gray-100 shadow-sm'}`}>
              <Heart className="h-8 w-8 text-green-600 mx-auto mb-2" />
              <div className="text-3xl font-black">{adminReports.donationsCount}</div>
              <div className="text-gray-500 text-sm font-semibold">Total Donations Listed</div>
            </div>
            <div className={`p-6 border-2 rounded-2xl text-center ${elderlyMode ? 'bg-zinc-950 border-yellow-300' : 'bg-white border-gray-100 shadow-sm'}`}>
              <Users className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <div className="text-3xl font-black">{adminReports.ngosCount}</div>
              <div className="text-gray-500 text-sm font-semibold">Verified NGO Partners</div>
            </div>
            <div className={`p-6 border-2 rounded-2xl text-center ${elderlyMode ? 'bg-zinc-950 border-yellow-300' : 'bg-white border-gray-100 shadow-sm'}`}>
              <ShieldAlert className="h-8 w-8 text-rose-600 mx-auto mb-2" />
              <div className="text-3xl font-black">{adminReports.usersCount}</div>
              <div className="text-gray-500 text-sm font-semibold">Registered Accounts</div>
            </div>
          </div>
        )}

        {/* MAIN DATA TABLES / LISTINGS */}
        <div className={`border-2 rounded-2xl p-6 ${
          elderlyMode ? 'bg-zinc-950 border-yellow-300' : 'bg-white border-gray-100 shadow-sm'
        }`}>
          <h2 className={`font-bold border-b pb-3 mb-6 ${
            elderlyMode ? 'text-3xl border-yellow-300 text-yellow-300' : 'text-xl text-gray-800'
          }`}>
            {user.role === 'donor' && 'My Food Donations History'}
            {user.role === 'ngo' && 'Available & Scheduled Pickups'}
            {user.role === 'admin' && 'Admin Console: All Database Records'}
          </h2>

          {loading ? (
            <div className="text-center py-12">
              <p className={`animate-pulse ${elderlyMode ? 'text-2xl font-bold' : 'text-gray-500'}`}>
                Loading details...
              </p>
            </div>
          ) : donations.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <p className={elderlyMode ? 'text-2xl font-bold' : 'text-gray-500'}>
                No listings recorded yet.
              </p>
              {user.role === 'donor' && (
                <Button onClick={() => navigate('/donate')} variant="primary" className="mx-auto">
                  Submit First Donation
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {donations.map((donation) => (
                <div
                  key={donation.id}
                  className={`p-6 border-2 rounded-xl transition duration-150 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 ${
                    elderlyMode 
                      ? 'bg-black border-yellow-300 text-yellow-300' 
                      : 'bg-gray-50 border-gray-100 hover:bg-gray-100/50'
                  }`}
                  onMouseEnter={() => {
                    if (elderlyMode) {
                      speak(
                        `Donation from ${donation.donor_name}. ${donation.quantity} meals. Status is ${donation.status}.`
                      );
                    }
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className={`font-black ${elderlyMode ? 'text-2xl' : 'text-lg text-gray-800'}`}>
                        {donation.quantity} Meals ({donation.food_type})
                      </span>
                      <span className={getStatusBadge(donation.status)}>
                        {donation.status}
                      </span>
                    </div>

                    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-500'}`}>
                      <p><strong>Donor:</strong> {donation.donor_name} ({donation.donor_phone})</p>
                      <p><strong>Address:</strong> {donation.pickup_address}</p>
                      <p><strong>Scheduled:</strong> {donation.date} at {donation.time}</p>
                      {donation.ngo_id && (
                        <p className={elderlyMode ? 'text-yellow-100 font-bold' : 'text-green-600 font-semibold'}>
                          <strong>NGO Assigned:</strong> (Assigned ID: {donation.ngo_id})
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions based on Roles & Status */}
                  <div className="flex gap-3 w-full md:w-auto">
                    {/* NGO Claiming Flow */}
                    {user.role === 'ngo' && donation.status === 'Pending' && (
                      <Button
                        onClick={() => handleAcceptDonation(donation.id)}
                        disabled={actionLoading === donation.id}
                        variant="primary"
                        speakText="Click here to accept and claim this donation pickup."
                        className="w-full md:w-auto"
                      >
                        {actionLoading === donation.id ? 'Claiming...' : 'Accept Pickup ❤️'}
                      </Button>
                    )}

                    {/* NGO Pickup Completion Flow */}
                    {user.role === 'ngo' && donation.status === 'Accepted' && donation.ngo_id === user.ngoId && (
                      <Button
                        onClick={() => handleCompleteDonation(donation.id)}
                        disabled={actionLoading === donation.id}
                        variant="primary"
                        speakText="Click here to confirm you have successfully picked up and distributed this food."
                        className="w-full md:w-auto"
                      >
                        {actionLoading === donation.id ? 'Updating...' : 'Mark Completed ✓'}
                      </Button>
                    )}

                    {/* Admin management tools */}
                    {user.role === 'admin' && donation.status !== 'Completed' && (
                      <Button
                        onClick={() => handleCompleteDonation(donation.id)}
                        disabled={actionLoading === donation.id}
                        variant="danger"
                        className="w-full md:w-auto text-xs"
                      >
                        Force Complete
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
export default Dashboard;
