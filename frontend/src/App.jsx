import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Header from './components/Header';
import EventsPage from './pages/EventsPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import EventDetailsPage from './pages/EventDetailsPage';
import UserProfilePage from './pages/UserProfilePage';
import CreateEventPage from './pages/CreateEventPage';
import EditEventPage from './pages/EditEventPage';
import MyEventsPage from './pages/MyEventsPage';
import AttendingEventsPage from './pages/AttendingEventsPage';
import GroupsPage from './pages/GroupsPage';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <div className="min-h-screen bg-gray-50">
            <Header />
            <main>
              <Routes>
                <Route path="/" element={<EventsPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/events/:id" element={<EventDetailsPage />} />
                {/* Calendar route removed per request */}
                
                {/* Protected Routes */}
                <Route path="/profile" element={
                  <ProtectedRoute>
                    <UserProfilePage />
                  </ProtectedRoute>
                } />
                <Route path="/create-event" element={
                  <ProtectedRoute>
                    <CreateEventPage />
                  </ProtectedRoute>
                } />
                <Route path="/events/:id/edit" element={
                  <ProtectedRoute>
                    <EditEventPage />
                  </ProtectedRoute>
                } />
                <Route path="/my-events" element={
                  <ProtectedRoute>
                    <MyEventsPage />
                  </ProtectedRoute>
                } />
                <Route path="/attending" element={
                  <ProtectedRoute>
                    <AttendingEventsPage />
                  </ProtectedRoute>
                } />
                <Route path="/groups" element={
                  <ProtectedRoute>
                    <GroupsPage />
                  </ProtectedRoute>
                } />
              </Routes>
            </main>
          </div>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
