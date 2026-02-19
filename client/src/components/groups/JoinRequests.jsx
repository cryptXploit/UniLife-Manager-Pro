import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const JoinRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [selectedRole, setSelectedRole] = useState({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('Fetching join requests for user:', user?.email);
      
      const response = await api.get('/groups/join-requests');
      console.log('Join requests response:', response.data);
      
      if (response.data.success) {
        setRequests(response.data.requests);
        if (response.data.requests.length === 0) {
          console.log('No pending requests found');
        }
      }
    } catch (err) {
      console.error('Failed to fetch requests:', err);
      setError(err.response?.data?.message || 'Failed to fetch requests');
    } finally {
      setLoading(false);
    }
  };

  const confirmAction = (requestId, status) => {
    const request = requests.find(r => r._id === requestId);
    const actionType = status === 'approved' ? 'approve' : 'reject';
    const roleToAssign = selectedRole[requestId] || request?.requestedRole || 'student';
    
    setPendingAction({
      requestId,
      status,
      userName: request?.user.name,
      roleToAssign: status === 'approved' ? roleToAssign : null
    });
    setShowConfirmModal(true);
  };

  const handleConfirmedAction = async () => {
    if (!pendingAction) return;

    const { requestId, status, roleToAssign } = pendingAction;
    
    setProcessingId(requestId);
    setError('');
    setShowConfirmModal(false);

    try {
      const response = await api.put(`/groups/join-request/${requestId}`, { 
        status,
        assignRole: roleToAssign 
      });
      
      if (response.data.success) {
        setRequests(requests.filter(req => req._id !== requestId));
      }
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${status} request`);
    } finally {
      setProcessingId(null);
      setPendingAction(null);
    }
  };

  const handleRoleChange = (requestId, role) => {
    setSelectedRole({
      ...selectedRole,
      [requestId]: role
    });
  };

  const getRoleBadgeColor = (role) => {
    switch(role) {
      case 'admin':
        return 'bg-purple-100 text-purple-800';
      case 'teacher':
        return 'bg-blue-100 text-blue-800';
      case 'cr':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Only show for admins (teacher, cr, admin)
  if (!user || !['admin', 'teacher', 'cr'].includes(user.role)) {
    return null;
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-800">Pending Join Requests</h3>
          <button 
            onClick={fetchRequests}
            className="text-indigo-600 hover:text-indigo-800 p-1 rounded-full hover:bg-indigo-50 transition-colors"
            title="Refresh"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
        
        {error && (
          <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {requests.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-2">No pending join requests</p>
            <p className="text-xs text-gray-400">When someone requests to join, they'll appear here</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
            {requests.map((request) => (
              <div
                key={request._id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
              >
                <div className="flex flex-col space-y-3">
                  {/* User Info */}
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold">
                        {request.user.name.charAt(0).toUpperCase()}
                      </div>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-800">{request.user.name}</h4>
                      <p className="text-sm text-gray-500">{request.user.email}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <span className={`text-xs px-2 py-1 rounded-full ${getRoleBadgeColor(request.user.role)}`}>
                          Current: {request.user.role}
                        </span>
                        <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full">
                          Requesting: {request.requestedRole || 'student'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Group Info */}
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Group:</span> {request.group.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Requested: {new Date(request.requestedAt).toLocaleString()}
                    </p>
                  </div>

                  {/* Role Selection for Approval */}
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-gray-700">Approve as:</label>
                    <select
                      value={selectedRole[request._id] || request.requestedRole || 'student'}
                      onChange={(e) => handleRoleChange(request._id, e.target.value)}
                      className="text-sm border border-gray-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="cr">CR</option>
                    </select>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2 pt-2">
                    <button
                      onClick={() => confirmAction(request._id, 'approved')}
                      disabled={processingId === request._id}
                      className={`flex-1 px-3 py-2 text-sm font-medium rounded-md text-white flex items-center justify-center space-x-1 ${
                        processingId === request._id
                          ? 'bg-green-400'
                          : 'bg-green-600 hover:bg-green-700'
                      } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors`}
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      <span>{processingId === request._id ? 'Processing...' : 'Approve'}</span>
                    </button>
                    <button
                      onClick={() => confirmAction(request._id, 'rejected')}
                      disabled={processingId === request._id}
                      className={`flex-1 px-3 py-2 text-sm font-medium rounded-md text-white flex items-center justify-center space-x-1 ${
                        processingId === request._id
                          ? 'bg-red-400'
                          : 'bg-red-600 hover:bg-red-700'
                      } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors`}
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      <span>{processingId === request._id ? '...' : 'Reject'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && pendingAction && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[60] flex items-center justify-center">
          <div className="relative p-5 border w-96 shadow-lg rounded-lg bg-white">
            <div className="text-center">
              <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-4 ${
                pendingAction.status === 'approved' ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {pendingAction.status === 'approved' ? (
                  <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {pendingAction.status === 'approved' ? 'Approve Request' : 'Reject Request'}
              </h3>
              <p className="text-sm text-gray-500 mb-2">
                Are you sure you want to {pendingAction.status} the request from{' '}
                <span className="font-medium text-gray-700">{pendingAction.userName}</span>?
              </p>
              {pendingAction.status === 'approved' && (
                <p className="text-sm text-gray-500 mb-4">
                  They will be added as <span className="font-medium text-indigo-600">{pendingAction.roleToAssign}</span>
                </p>
              )}
              <div className="flex space-x-3">
                <button
                  onClick={handleConfirmedAction}
                  className={`flex-1 px-4 py-2 text-white rounded-lg transition-colors ${
                    pendingAction.status === 'approved' 
                      ? 'bg-green-600 hover:bg-green-700' 
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Yes, {pendingAction.status === 'approved' ? 'Approve' : 'Reject'}
                </button>
                <button
                  onClick={() => {
                    setShowConfirmModal(false);
                    setPendingAction(null);
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  No, Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default JoinRequests;