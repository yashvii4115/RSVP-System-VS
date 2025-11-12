import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { eventsAPI, rsvpAPI, ratingsAPI, commentsAPI } from '../services/api';

const EventDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showSuccess, showError } = useToast();
  
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userRSVP, setUserRSVP] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [userRating, setUserRating] = useState(null);
  const [comments, setComments] = useState([]);
  const [attendeeCount, setAttendeeCount] = useState(0);
  const [eventRSVPs, setEventRSVPs] = useState([]);
  const [showAttendees, setShowAttendees] = useState(false);
  
  // RSVP state
  const [rsvpLoading, setRsvpLoading] = useState(false);
  
  // Rating state
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [ratingData, setRatingData] = useState({ rating: 5, review: '' });
  
  // Comment state
  const [newComment, setNewComment] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  useEffect(() => {
    if (id) {
      fetchEventDetails();
      if (isAuthenticated) {
        fetchUserRSVP();
        fetchUserRating();
        if (event && user && event.createdBy?._id === user.id) {
          fetchEventRSVPs();
        }
      }
      fetchRatings();
      fetchComments();
    }
  }, [id, isAuthenticated]);

  const fetchEventDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('Fetching event details for ID:', id);
      const response = await eventsAPI.getEvent(id);
      console.log('Event response:', response.data);
      
      if (response.data && response.data.event) {
        setEvent(response.data.event);
        setAttendeeCount(response.data.event.attendees?.length || 0);
      } else {
        setError('Event not found');
      }
    } catch (err) {
      console.error('Error fetching event:', err);
      setError(err.response?.data?.message || 'Failed to fetch event details');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserRSVP = async () => {
    try {
      const response = await rsvpAPI.getUserEventRSVP(id);
      setUserRSVP(response.data.rsvp);
    } catch (err) {
      // User hasn't RSVPed yet, which is fine
      console.log('No RSVP found for user');
    }
  };

  const fetchUserRating = async () => {
    try {
      const response = await ratingsAPI.getUserEventRating(id);
      setUserRating(response.data.rating);
      setRatingData({
        rating: response.data.rating.rating,
        review: response.data.rating.review || ''
      });
    } catch (err) {
      // User hasn't rated yet, which is fine
      console.log('No rating found for user');
    }
  };

  const fetchRatings = async () => {
    try {
      const response = await ratingsAPI.getEventRatings(id);
      setRatings(response.data.ratings || []);
    } catch (err) {
      console.error('Failed to fetch ratings:', err);
      setRatings([]);
    }
  };

  const fetchComments = async () => {
    try {
      const response = await commentsAPI.getEventComments(id);
      setComments(response.data.comments || []);
    } catch (err) {
      console.error('Failed to fetch comments:', err);
      setComments([]);
    }
  };

  const fetchEventRSVPs = async () => {
    try {
      const response = await rsvpAPI.getEventRSVPs(id);
      setEventRSVPs(response.data.rsvps || []);
    } catch (err) {
      console.error('Failed to fetch event RSVPs:', err);
      setEventRSVPs([]);
    }
  };

  const handleRSVP = async (status) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      setRsvpLoading(true);
      await rsvpAPI.createRSVP(id, { status });
      
      // Show success message
      const statusLabels = {
        attending: "You're attending!",
        maybe: "You've marked as maybe",
        not_attending: "You've marked as not attending"
      };
      showSuccess(statusLabels[status]);
      
      await fetchUserRSVP();
      await fetchEventDetails(); // Refresh to get updated attendee count
      if (isOrganizer) {
        await fetchEventRSVPs(); // Refresh organizer's attendee list
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to RSVP');
    } finally {
      setRsvpLoading(false);
    }
  };

  const handleCancelRSVP = async () => {
    try {
      setRsvpLoading(true);
      await rsvpAPI.deleteRSVP(id);
      setUserRSVP(null);
      showSuccess('RSVP removed successfully');
      await fetchEventDetails(); // Refresh to get updated attendee count
      if (isOrganizer) {
        await fetchEventRSVPs(); // Refresh organizer's attendee list
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to cancel RSVP');
    } finally {
      setRsvpLoading(false);
    }
  };

  const handleSubmitRating = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await ratingsAPI.createOrUpdateRating(id, ratingData);
      showSuccess('Rating submitted successfully!');
      await fetchUserRating();
      await fetchRatings();
      await fetchEventDetails(); // Refresh to get updated average rating
      setShowRatingForm(false);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to submit rating');
    }
  };

  const handleLikeRating = async (ratingId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await ratingsAPI.likeRating(ratingId);
      await fetchRatings();
    } catch (err) {
      console.error('Failed to toggle like:', err);
    }
  };

  const handleDislikeRating = async (ratingId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await ratingsAPI.dislikeRating(ratingId);
      await fetchRatings();
    } catch (err) {
      console.error('Failed to toggle dislike:', err);
    }
  };

  const handleSubmitComment = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (!newComment.trim()) return;

    try {
      setCommentLoading(true);
      await commentsAPI.createComment(id, { content: newComment });
      setNewComment('');
      showSuccess('Comment posted successfully!');
      await fetchComments();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to submit comment');
    } finally {
      setCommentLoading(false);
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (err) {
      return 'Invalid Date';
    }
  };

  const formatTime = (timeObj) => {
    try {
      if (timeObj && timeObj.start) {
        return new Date(`2000-01-01T${timeObj.start}`).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });
      }
      return 'Time TBD';
    } catch (err) {
      return 'Time TBD';
    }
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <svg
        key={i}
        className={`w-5 h-5 ${i < rating ? 'text-yellow-400' : 'text-gray-300'}`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ));
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading event details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
            <h2 className="text-xl font-bold text-red-900 mb-2">Error</h2>
            <p className="text-red-700 mb-4">{error}</p>
            <div className="space-x-4">
              <button
                onClick={() => fetchEventDetails()}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
              >
                Try Again
              </button>
              <Link 
                to="/events" 
                className="text-red-600 hover:text-red-800 underline"
              >
                Go back to events
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Event not found state
  if (!event) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Event not found</h2>
          <p className="text-gray-600 mb-4">The event you're looking for doesn't exist or has been removed.</p>
          <Link 
            to="/events" 
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Browse Events
          </Link>
        </div>
      </div>
    );
  }

  const isEventPast = new Date(event.date) < new Date();
  const canRate = isAuthenticated && isEventPast && userRSVP?.status === 'attending';
  const isOrganizer = event && user && event.createdBy?._id === user.id;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Link
          to="/events"
          className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-6 transition-colors"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Events
        </Link>

        {/* Professional Event Header - Like Meetup.com */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-8">
          {/* Event Category Banner */}
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 h-2"></div>
          
          <div className="p-8">
            {/* Event Title and Basic Info */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  {event.category}
                </span>
                {isEventPast && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                    Past Event
                  </span>
                )}
              </div>

              <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">{event.title}</h1>
              
              {/* Event Rating */}
              {event.averageRating > 0 && (
                <div className="flex items-center mb-4">
                  <div className="flex items-center mr-2">
                    {renderStars(Math.round(event.averageRating))}
                  </div>
                  <span className="text-sm text-gray-600">
                    {event.averageRating.toFixed(1)} ({event.totalRatings} reviews)
                  </span>
                </div>
              )}

              {/* Event Organizer */}
              <div className="flex items-center text-gray-600 mb-6">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Organized by {event.createdBy?.name || 'Unknown'}</span>
                {isOrganizer && (
                  <span className="ml-3 px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
                    You're the organizer
                  </span>
                )}
              </div>
            </div>

            {/* Event Details Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column - Event Details */}
              <div className="lg:col-span-2 space-y-6">
                {/* Date, Time, Location */}
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Details</h3>
                  <div className="space-y-4">
                    <div className="flex items-start">
                      <svg className="w-5 h-5 text-gray-400 mr-3 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <div>
                        <p className="font-medium text-gray-900">{formatDate(event.date)}</p>
                        <p className="text-gray-600">{formatTime(event.time)}</p>
                      </div>
                    </div>

                    <div className="flex items-start">
                      <svg className="w-5 h-5 text-gray-400 mr-3 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <div>
                        <p className="font-medium text-gray-900">
                          {event.location?.address || 'Location TBD'}
                        </p>
                        {event.location?.city && (
                          <p className="text-gray-600">
                            {event.location.city}, {event.location.state}, {event.location.country}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center">
                      <svg className="w-5 h-5 text-gray-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                      <div>
                        <p className="font-medium text-gray-900">
                          {event.price === 0 ? 'Free' : `₹${event.price}`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">About this event</h3>
                  <div className="prose prose-blue max-w-none">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{event.description}</p>
                  </div>
                </div>

                {/* Requirements */}
                {event.requirements && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Requirements</h3>
                    <p className="text-gray-700">{event.requirements}</p>
                  </div>
                )}
              </div>

              {/* Right Column - RSVP and Actions */}
              <div className="space-y-6">
                {/* RSVP Card */}
                <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                  <div className="text-center mb-4">
                    <p className="text-2xl font-bold text-green-600">
                      {event.price === 0 ? 'Free' : `₹${event.price}`}
                    </p>
                    <p className="text-sm text-gray-500">
                      {attendeeCount} of {event.capacity || event.maxAttendees || '∞'} spots taken
                    </p>
                  </div>

                  {!isEventPast && !isOrganizer && (
                    <div className="space-y-3">
                      {userRSVP ? (
                        <div>
                          <p className="text-sm text-gray-600 mb-3 text-center">
                            Your RSVP: <span className="font-semibold capitalize text-green-600">{userRSVP.status.replace('_', ' ')}</span>
                          </p>
                          <div className="space-y-2">
                            {userRSVP.status !== 'attending' && (
                              <button
                                onClick={() => handleRSVP('attending')}
                                disabled={rsvpLoading}
                                className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 font-medium"
                              >
                                {rsvpLoading ? 'Updating...' : 'Change to Attending'}
                              </button>
                            )}
                            {userRSVP.status !== 'maybe' && (
                              <button
                                onClick={() => handleRSVP('maybe')}
                                disabled={rsvpLoading}
                                className="w-full bg-yellow-500 text-white py-3 px-4 rounded-lg hover:bg-yellow-600 transition-colors disabled:opacity-50 font-medium"
                              >
                                {rsvpLoading ? 'Updating...' : 'Change to Maybe'}
                              </button>
                            )}
                            {userRSVP.status !== 'not_attending' && (
                              <button
                                onClick={() => handleRSVP('not_attending')}
                                disabled={rsvpLoading}
                                className="w-full bg-gray-500 text-white py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50 font-medium"
                              >
                                {rsvpLoading ? 'Updating...' : 'Change to Not Attending'}
                              </button>
                            )}
                            <button
                              onClick={handleCancelRSVP}
                              disabled={rsvpLoading}
                              className="w-full bg-red-50 text-red-700 border border-red-200 py-2 px-4 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50 font-medium text-sm"
                            >
                              {rsvpLoading ? 'Removing...' : 'Remove RSVP'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <button
                            onClick={() => handleRSVP('attending')}
                            disabled={rsvpLoading}
                            className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 font-medium"
                          >
                            {rsvpLoading ? 'Processing...' : '✓ I\'ll Attend'}
                          </button>
                          <button
                            onClick={() => handleRSVP('maybe')}
                            disabled={rsvpLoading}
                            className="w-full bg-yellow-500 text-white py-3 px-4 rounded-lg hover:bg-yellow-600 transition-colors disabled:opacity-50 font-medium"
                          >
                            {rsvpLoading ? 'Processing...' : '? Maybe'}
                          </button>
                          <button
                            onClick={() => handleRSVP('not_attending')}
                            disabled={rsvpLoading}
                            className="w-full bg-gray-500 text-white py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50 font-medium"
                          >
                            {rsvpLoading ? 'Processing...' : '✗ Can\'t Attend'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {isEventPast && (
                    <div className="text-center text-gray-500">
                      <p>This event has ended</p>
                    </div>
                  )}

                  {isOrganizer && (
                    <div className="text-center space-y-3">
                      <Link
                        to={`/events/${event._id}/edit`}
                        className="inline-flex items-center justify-center w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit Event
                      </Link>
                      
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.href);
                          showSuccess('Event link copied to clipboard!');
                        }}
                        className="w-full bg-green-50 text-green-700 border border-green-200 py-2 px-4 rounded-lg hover:bg-green-100 transition-colors font-medium text-sm"
                      >
                        📋 Share Event Link
                      </button>
                    </div>
                  )}
                </div>

                {/* Attendee Stats */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-2">Event Stats</h4>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex justify-between">
                      <span>Attendees:</span>
                      <span className="font-medium">{attendeeCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Capacity:</span>
                      <span className="font-medium">{event.capacity || event.maxAttendees || '∞'}</span>
                    </div>
                    {event.averageRating > 0 && (
                      <div className="flex justify-between">
                        <span>Rating:</span>
                        <span className="font-medium">{event.averageRating.toFixed(1)}/5</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Organizer: Attendee Management */}
        {isOrganizer && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Manage Attendees</h3>
              <button
                onClick={() => setShowAttendees(!showAttendees)}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                {showAttendees ? 'Hide' : 'Show'} Attendee List ({eventRSVPs.length})
              </button>
            </div>

            {/* RSVP Summary */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-green-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-600">
                  {eventRSVPs.filter(rsvp => rsvp.status === 'attending').length}
                </div>
                <div className="text-sm text-green-700">Attending</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {eventRSVPs.filter(rsvp => rsvp.status === 'maybe').length}
                </div>
                <div className="text-sm text-yellow-700">Maybe</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-gray-600">
                  {eventRSVPs.filter(rsvp => rsvp.status === 'not_attending').length}
                </div>
                <div className="text-sm text-gray-700">Not Attending</div>
              </div>
            </div>

            {/* Attendee List */}
            {showAttendees && (
              <div className="space-y-4">
                {eventRSVPs.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No RSVPs yet. Share your event link to get attendees!
                  </div>
                ) : (
                  <div>
                    {['attending', 'maybe', 'not_attending'].map(status => {
                      const statusRSVPs = eventRSVPs.filter(rsvp => rsvp.status === status);
                      if (statusRSVPs.length === 0) return null;

                      const statusLabels = {
                        attending: 'Attending',
                        maybe: 'Maybe',
                        not_attending: 'Not Attending'
                      };

                      const statusColors = {
                        attending: 'border-green-200 bg-green-50',
                        maybe: 'border-yellow-200 bg-yellow-50',
                        not_attending: 'border-gray-200 bg-gray-50'
                      };

                      return (
                        <div key={status} className={`border rounded-lg p-4 ${statusColors[status]}`}>
                          <h4 className="font-semibold text-gray-900 mb-3">
                            {statusLabels[status]} ({statusRSVPs.length})
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {statusRSVPs.map(rsvp => (
                              <div key={rsvp._id} className="bg-white p-3 rounded border">
                                <div className="flex items-center space-x-3">
                                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                    <span className="text-blue-600 font-semibold text-sm">
                                      {rsvp.user?.name?.charAt(0).toUpperCase() || 'U'}
                                    </span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                      {rsvp.user?.name || 'Unknown User'}
                                    </p>
                                    <p className="text-xs text-gray-500 truncate">
                                      {rsvp.user?.email}
                                    </p>
                                    <p className="text-xs text-gray-400">
                                      RSVP'd {new Date(rsvp.createdAt).toLocaleDateString()}
                                    </p>
                                  </div>
                                </div>
                                {rsvp.notes && (
                                  <div className="mt-2 text-xs text-gray-600 bg-gray-50 p-2 rounded">
                                    <strong>Note:</strong> {rsvp.notes}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Rating Section */}
        {canRate && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-xl font-semibold mb-4">Rate this event</h3>
            
            {userRating ? (
              <div className="space-y-3">
                <div className="flex items-center">
                  <span className="mr-2">Your rating:</span>
                  {renderStars(userRating.rating)}
                </div>
                {userRating.review && (
                  <p className="text-gray-700">{userRating.review}</p>
                )}
                <button
                  onClick={() => setShowRatingForm(true)}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Edit rating
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowRatingForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Rate this event
              </button>
            )}

            {showRatingForm && (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                  <div className="flex space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setRatingData({ ...ratingData, rating: star })}
                        className="focus:outline-none"
                      >
                        <svg
                          className={`w-8 h-8 ${star <= ratingData.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      </button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Review (optional)</label>
                  <textarea
                    value={ratingData.review}
                    onChange={(e) => setRatingData({ ...ratingData, review: e.target.value })}
                    rows="3"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Share your experience..."
                  />
                </div>
                
                <div className="flex space-x-3">
                  <button
                    onClick={handleSubmitRating}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Submit Rating
                  </button>
                  <button
                    onClick={() => setShowRatingForm(false)}
                    className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Ratings List */}
        {ratings.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-xl font-semibold mb-6">Reviews & Ratings</h3>
            
            <div className="space-y-6">
              {ratings.map((rating) => (
                <div key={rating._id} className="border-b border-gray-200 pb-6 last:border-b-0">
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">
                        {rating.user?.name?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="font-medium text-gray-900">{rating.user?.name}</span>
                        <div className="flex items-center">
                          {renderStars(rating.rating)}
                        </div>
                        <span className="text-sm text-gray-500">
                          {new Date(rating.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      
                      {rating.review && (
                        <p className="text-gray-700 mb-3">{rating.review}</p>
                      )}
                      
                      {/* Like/Dislike buttons */}
                      {isAuthenticated && (
                        <div className="flex items-center space-x-4">
                          <button
                            onClick={() => handleLikeRating(rating._id)}
                            className={`flex items-center space-x-1 text-sm ${
                              rating.likes?.includes(user?.id) ? 'text-green-600' : 'text-gray-500'
                            } hover:text-green-600`}
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                            </svg>
                            <span>{rating.likes?.length || 0}</span>
                          </button>
                          
                          <button
                            onClick={() => handleDislikeRating(rating._id)}
                            className={`flex items-center space-x-1 text-sm ${
                              rating.dislikes?.includes(user?.id) ? 'text-red-600' : 'text-gray-500'
                            } hover:text-red-600`}
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 113 0v6zM14 9.667v-5.43a2 2 0 00-1.106-1.79l-.05-.025A4 4 0 0011.057 2H5.64a2 2 0 00-1.962 1.608l-1.2 6A2 2 0 004.44 12H8v4a2 2 0 002 2 1 1 0 001-1v-.667a4 4 0 01.8-2.4l1.4-1.866a4 4 0 00.8-2.4z" />
                            </svg>
                            <span>{rating.dislikes?.length || 0}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Comments Section */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-6">Discussion</h3>
          
          {/* Add Comment */}
          {isAuthenticated ? (
            <div className="mb-6">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows="3"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3"
                placeholder="Share your thoughts about this event..."
              />
              <button
                onClick={handleSubmitComment}
                disabled={commentLoading || !newComment.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {commentLoading ? 'Posting...' : 'Post Comment'}
              </button>
            </div>
          ) : (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-gray-600">
                <Link to="/login" className="text-blue-600 hover:text-blue-800">Sign in</Link> to join the discussion
              </p>
            </div>
          )}

          {/* Comments List */}
          <div className="space-y-4">
            {comments.length === 0 ? (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-gray-500">No comments yet. Be the first to start the discussion!</p>
              </div>
            ) : (
              comments.map((comment) => (
                <div key={comment._id} className="border-b border-gray-200 pb-4 last:border-b-0">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold text-sm">
                        {comment.user?.name?.charAt(0).toUpperCase() || 
                         comment.author?.firstName?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-gray-900">
                          {comment.user?.name || comment.author?.name || 'Unknown User'}
                        </span>
                        <span className="text-sm text-gray-500">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-gray-700">{comment.content}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventDetailsPage;