import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import LeadsPage from './pages/LeadsPage';
import LeadDetailPage from './pages/LeadDetailPage';
import BulkUploadPage from './pages/BulkUploadPage';
import DealsAndLostPage from './pages/DealsAndLostPage';
import PropertiesPage from './pages/PropertiesPage';
import PublicPropertyPage from './pages/PublicPropertyPage';
import ProjectsPage from './pages/ProjectsPage';
import PublicProjectPage from './pages/PublicProjectPage';
import BuildingManagementPage, { PublicBuildingPage } from './pages/BuildingManagementPage';
import PostSalePage from './pages/PostSalePage';
import WhatsAppSuitePage from './pages/WhatsAppSuitePage';
import ReportsPage from './pages/ReportsPage';
import ContactBookPage from './pages/ContactBookPage';
import { AttendancePage, CallReportsPage, DiscoveryCallsPage, VisitReportsPage } from './pages/OperationsPages';
import IntegrationsPage from './pages/IntegrationsPage';
import StaffPage from './pages/StaffPage';
import BrochurePage, { PublicBrochurePage } from './pages/BrochurePage';
import WebsiteBuilderPage from './pages/WebsiteBuilderPage';
import PublicWebsitePage from './pages/PublicWebsitePage';
import { AiAgentPage, ProfilePage, PublicFormPage, SettingsPage } from './pages/SettingsProfileAiPages';
import AdminPage from './pages/AdminPage';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">Loading Antoc AI CRM...</div>;
  if (!user) return <Navigate to="/auth/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />

          {/* Public Customer-Facing Portals & Tracked Micro-Sites */}
          <Route path="/site" element={<PublicWebsitePage />} />
          <Route path="/property/:id" element={<PublicPropertyPage />} />
          <Route path="/projects/:id" element={<PublicProjectPage />} />
          <Route path="/building/:id" element={<PublicBuildingPage />} />
          <Route path="/brochure/:slug" element={<PublicBrochurePage />} />
          <Route path="/form/:slug" element={<PublicFormPage />} />

          {/* Protected CRM Workspace */}
          <Route path="/dashboard/realestate-dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/dashboard/realestate-leads" element={<Protected><LeadsPage /></Protected>} />
          <Route path="/dashboard/realestate-leads/bulk-upload" element={<Protected><BulkUploadPage /></Protected>} />
          <Route path="/dashboard/realestate-leads/:id" element={<Protected><LeadDetailPage /></Protected>} />
          <Route path="/dashboard/deals" element={<Protected><DealsAndLostPage mode="deals" /></Protected>} />
          <Route path="/dashboard/lost-leads" element={<Protected><DealsAndLostPage mode="lost" /></Protected>} />
          <Route path="/dashboard/properties" element={<Protected><PropertiesPage /></Protected>} />
          <Route path="/dashboard/projects" element={<Protected><ProjectsPage /></Protected>} />
          <Route path="/dashboard/building-management" element={<Protected><BuildingManagementPage /></Protected>} />
          <Route path="/dashboard/post-sale" element={<Protected><PostSalePage /></Protected>} />
          <Route path="/dashboard/whatsapp" element={<Protected><WhatsAppSuitePage /></Protected>} />
          <Route path="/dashboard/reports" element={<Protected><ReportsPage /></Protected>} />
          <Route path="/dashboard/contact-book" element={<Protected><ContactBookPage /></Protected>} />
          <Route path="/dashboard/attendance" element={<Protected><AttendancePage /></Protected>} />
          <Route path="/dashboard/call-reporting" element={<Protected><CallReportsPage /></Protected>} />
          <Route path="/dashboard/visit-reporting" element={<Protected><VisitReportsPage /></Protected>} />
          <Route path="/dashboard/discovery-calls" element={<Protected><DiscoveryCallsPage /></Protected>} />
          <Route path="/dashboard/integration" element={<Protected><IntegrationsPage /></Protected>} />
          <Route path="/dashboard/staff" element={<Protected><StaffPage /></Protected>} />
          <Route path="/dashboard/brochure" element={<Protected><BrochurePage /></Protected>} />
          <Route path="/dashboard/website" element={<Protected><WebsiteBuilderPage /></Protected>} />
          <Route path="/dashboard/settings" element={<Protected><SettingsPage /></Protected>} />
          <Route path="/dashboard/profile" element={<Protected><ProfilePage /></Protected>} />
          <Route path="/dashboard/ai-agent" element={<Protected><AiAgentPage /></Protected>} />
          <Route path="/dashboard/admin" element={<Protected><AdminPage /></Protected>} />

          {/* Friendly route aliases */}
          <Route path="/dashboard/leads" element={<Navigate to="/dashboard/realestate-leads" replace />} />
          <Route path="/dashboard/leads/:id" element={<Protected><LeadDetailPage /></Protected>} />
          <Route path="/dashboard/integrations" element={<Navigate to="/dashboard/integration" replace />} />
          <Route path="/dashboard/call-reports" element={<Navigate to="/dashboard/call-reporting" replace />} />
          <Route path="/dashboard/visit-reports" element={<Navigate to="/dashboard/visit-reporting" replace />} />

          <Route path="*" element={<Navigate to="/dashboard/realestate-dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL; 
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = 
 createClient(supabaseUrl, supabaseAnonKey);
export default function App() {
const [user, setUser] = useState(null);
const [role, setRole] = useState(null);
const [loading, setLoading] = useState(true);
useEffect(() => {
supabase.auth.getSession().then(({ data }) => {
setUser(data.session?.user || null);
setLoading(false);
});
const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
setUser(session?.user || null);
});
return () => subscription.unsubscribe();
}, []);
useEffect(() => {
if (user) {
async function fetchRole() {
const { data, error } = await supabase
.from('profiles')
.select('role')
.eq('id', user.id)
.single();
if (data) setRole(data.role);
}
fetchRole();
}
}, [user]);
const handleAuth = async (e, type) => {
e.preventDefault();
if (type === 'signup') {
await supabase.auth.signUp({ email: 'rushikesh@example.com', password: 'password123' });
} else {
await supabase.auth.signInWithPassword({
email: 'rushikesh@example.com',
password: 'password123',
});
}
};
const handleSyncCall = async () => {
if (!user) return;
// 1. इंसर्ट डायरेक्ट रिकॉर्ड
await supabase
.from('call_logs')
.insert([
{
user_id: user.id,
phone_number: '+919876543210',
call_type: 'outgoing',
duration_seconds: 120,
called_at: new Date().toISOString(),
notes: 'Edge function trigger',
},
 ]);
// 2. क्लाउडफ्लेयर/एज फंक्शन को कॉल
try {
const { data, error } = await supabase.functions.invoke('recordCall', {
body: {
userId: user.id,
phone: '+919876543210',
status: 'success',
},
});
console.log('Edge response:', data);
} catch (err) {
console.error('Edge call failed:', err);
}
};
const handleLogout = async () => {
await supabase.auth.signOut();
};
if (loading) return 
Loading...
;
if (!user) {
return (


Welcome to the Real Estate CRM

<button onClick={(e) => handleAuth(e, 'signup')} className="block bg-blue-600 text-white px-4 py-2 rounded">Sign Up
<button onClick={(e) => handleAuth(e, 'signin')} className="block bg-gray-600 text-white px-4 py-2 rounded">Sign In

);
}
return (




Real Estate CRM

Logged in as: {user.email}

Role: {role || 'Loading...'}


<button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded">Log Out
<button onClick={handleSyncCall} className="bg-green-600 text-white px-6 py-3 rounded font-semibold text-lg shadow">
Sync Call Log & Trigger Edge Function

{/* Role-Based Dashboard View */}


{role === 'owner' && (

 Owner Dashboard 👑

Full access to company analytics, staffing, and revenue reports.


)}
{role === 'staff' && (


 Staff Dashboard 📋

Access to daily leads, client follow-ups, and call logging.


)}
{!role && (


Loading role permissions...

)}


);
}
